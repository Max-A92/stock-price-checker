const chaiHttp = require('chai-http');
const chai = require('chai');
const assert = chai.assert;
const server = require('../server');

chai.use(chaiHttp);

suite('Functional Tests', function() {

  suite('GET /api/stock-prices => stockData object', function() {
    
    test('1 stock', function(done) {
      chai.request(server)
        .get('/api/stock-prices')
        .query({stock: 'goog'})
        .end(function(err, res){
          assert.equal(res.status, 200);
          assert.equal(res.body.stockData.stock, 'GOOG');
          assert.exists(res.body.stockData.price, 'GOOG should have a price');
          assert.exists(res.body.stockData.likes, 'GOOG should have likes');
          done();
        });
    });
    
    test('1 stock with like', function(done) {
      chai.request(server)
        .get('/api/stock-prices')
        .query({stock: 'goog', like: true})
        .end(function(err, res){
          assert.equal(res.status, 200);
          assert.equal(res.body.stockData.stock, 'GOOG');
          assert.exists(res.body.stockData.price, 'GOOG should have a price');
          assert.exists(res.body.stockData.likes, 'GOOG should have likes');
          assert.equal(res.body.stockData.likes, 1);
          done();
        });
    });
    
    test('1 stock with like again (ensure likes arent double counted)', function(done) {
      chai.request(server)
        .get('/api/stock-prices')
        .query({stock: 'goog', like: true})
        .end(function(err, res){
          assert.equal(res.status, 200);
          assert.equal(res.body.stockData.stock, 'GOOG');
          assert.exists(res.body.stockData.price, 'GOOG should have a price');
          assert.exists(res.body.stockData.likes, 'GOOG should have likes');
          assert.equal(res.body.stockData.likes, 1);
          done();
        });
    });
    
    test('2 stocks', function(done) {
      chai.request(server)
        .get('/api/stock-prices')
        .query({stock: ['goog', 'msft']})
        .end(function(err, res){
          assert.equal(res.status, 200);
          assert.isArray(res.body.stockData);
          assert.equal(res.body.stockData[0].stock, 'GOOG');
          assert.equal(res.body.stockData[1].stock, 'MSFT');
          assert.exists(res.body.stockData[0].price, 'GOOG should have a price');
          assert.exists(res.body.stockData[1].price, 'MSFT should have a price');
          assert.exists(res.body.stockData[0].rel_likes, 'GOOG should have rel_likes');
          assert.exists(res.body.stockData[1].rel_likes, 'MSFT should have rel_likes');
          done();
        });
    });
    
    test('2 stocks with like', function(done) {
      chai.request(server)
        .get('/api/stock-prices')
        .query({stock: ['goog', 'msft'], like: true})
        .end(function(err, res){
          assert.equal(res.status, 200);
          assert.isArray(res.body.stockData);
          assert.equal(res.body.stockData[0].stock, 'GOOG');
          assert.equal(res.body.stockData[1].stock, 'MSFT');
          assert.exists(res.body.stockData[0].price, 'GOOG should have a price');
          assert.exists(res.body.stockData[1].price, 'MSFT should have a price');
          assert.exists(res.body.stockData[0].rel_likes, 'GOOG should have rel_likes');
          assert.exists(res.body.stockData[1].rel_likes, 'MSFT should have rel_likes');
          done();
        });
    });

  });

});