'use strict';

const mongoose = require('mongoose');
const fetch = require('node-fetch');
const crypto = require('crypto');

mongoose.connect(process.env.DB_URI || 'mongodb://localhost:27017/stockchecker', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const StockSchema = new mongoose.Schema({
  symbol: { type: String, required: true },
  likes: { type: Number, default: 0 },
  likedIPs: [String]
});

const Stock = mongoose.model('Stock', StockSchema);

function anonymizeIP(ip) {
  return crypto.createHash('sha256').update(ip + 'salt123').digest('hex');
}

async function getStockPrice(symbol) {
  try {
    const response = await fetch(`https://stock-price-checker-proxy.freecodecamp.rocks/v1/stock/${symbol}/quote`);
    const data = await response.json();
    return parseFloat(data.latestPrice || data.price || 0);
  } catch (error) {
    console.error('Error fetching stock price:', error);
    return 0;
  }
}

async function addLike(symbol, clientIP) {
  const anonymizedIP = anonymizeIP(clientIP);
  
  try {
    let stock = await Stock.findOne({ symbol: symbol.toUpperCase() });
    
    if (!stock) {
      stock = new Stock({
        symbol: symbol.toUpperCase(),
        likes: 0,
        likedIPs: []
      });
    }
    
    if (!stock.likedIPs.includes(anonymizedIP)) {
      stock.likes += 1;
      stock.likedIPs.push(anonymizedIP);
      await stock.save();
    }
    
    return stock.likes;
  } catch (error) {
    console.error('Error adding like:', error);
    return 0;
  }
}

async function getLikes(symbol) {
  try {
    const stock = await Stock.findOne({ symbol: symbol.toUpperCase() });
    return stock ? stock.likes : 0;
  } catch (error) {
    console.error('Error getting likes:', error);
    return 0;
  }
}

module.exports = function (app) {

  app.route('/api/stock-prices')
    .get(async function (req, res) {
      const { stock, like } = req.query;
      const clientIP = req.ip || req.connection.remoteAddress || req.socket.remoteAddress || 'unknown';
      
      try {
        if (!stock) {
          return res.json({ error: 'Stock symbol required' });
        }
        
        let stocks = Array.isArray(stock) ? stock : stock.split(',');
        stocks = stocks.map(s => s.trim().toUpperCase());
        
        if (stocks.length === 2) {
          const [symbol1, symbol2] = stocks;
          
          const [price1, price2] = await Promise.all([
            getStockPrice(symbol1),
            getStockPrice(symbol2)
          ]);
          
          if (like === 'true') {
            await Promise.all([
              addLike(symbol1, clientIP),
              addLike(symbol2, clientIP)
            ]);
          }
          
          const [likes1, likes2] = await Promise.all([
            getLikes(symbol1),
            getLikes(symbol2)
          ]);
          
          const rel_likes1 = likes1 - likes2;
          const rel_likes2 = likes2 - likes1;
          
          return res.json({
            stockData: [
              {
                stock: symbol1,
                price: price1,
                rel_likes: rel_likes1
              },
              {
                stock: symbol2,
                price: price2,
                rel_likes: rel_likes2
              }
            ]
          });
          
        } else {
          const symbol = stocks[0];
          
          const price = await getStockPrice(symbol);
          
          if (like === 'true') {
            await addLike(symbol, clientIP);
          }
          
          const likes = await getLikes(symbol);
          
          return res.json({
            stockData: {
              stock: symbol,
              price: price,
              likes: likes
            }
          });
        }
        
      } catch (error) {
        console.error('API Error:', error);
        res.json({ error: 'Server error' });
      }
    });
    
};