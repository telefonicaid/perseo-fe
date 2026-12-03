/*
 * Copyright 2026 Telefonica Investigación y Desarrollo, S.A.U
 *
 * This file is part of perseo-fe
 *
 * perseo-fe is free software: you can redistribute it and/or
 * modify it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the
 * License, or (at your option) any later version.
 *
 * perseo-fe is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public
 * License along with perseo-fe. If not, see http://www.gnu.org/licenses/.
 */

'use strict';

var chai = require('chai'),
    sinon = require('sinon'),
    rewire = require('rewire'),
    db = rewire('../../lib/db');

describe('db', function() {
    describe('close', function() {
        it('should close the MongoClient for each database', function(done) {
            var databaseClient = { close: sinon.stub().resolves() },
                orionClient = { close: sinon.stub().resolves() };

            db.__set__('databaseClient', databaseClient);
            db.__set__('orionClient', orionClient);

            db.close(function(err) {
                chai.expect(err).to.not.exist;
                sinon.assert.calledOnce(databaseClient.close);

                db.orionClose(function(orionErr) {
                    chai.expect(orionErr).to.not.exist;
                    sinon.assert.calledOnce(orionClient.close);
                    done();
                });
            });
        });

        it('should pass MongoClient close errors to the callback', function(done) {
            var expectedError = new Error('close failed');
            db.__set__('databaseClient', { close: sinon.stub().rejects(expectedError) });

            db.close(function(err) {
                chai.expect(err).to.equal(expectedError);
                done();
            });
        });
    });
});
