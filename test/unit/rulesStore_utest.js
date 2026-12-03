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
    rulesStore = rewire('../../lib/models/rulesStore');

describe('rulesStore', function() {
    describe('Update', function() {
        it('should return the updated document when it contains a value field', function(done) {
            var updatedRule = {
                    name: 'rule1',
                    value: { enabled: true },
                    action: { type: 'update', parameters: {} }
                },
                collection = {
                    findOneAndUpdate: sinon.stub().resolves(updatedRule)
                },
                database = {
                    collection: sinon.stub().returns(collection)
                };

            rulesStore.__set__('myutils', {
                collectionExists: function(db, name, callback) {
                    callback(true);
                },
                logErrorIf: sinon.stub(),
                firstChars: sinon.stub().returns('')
            });
            rulesStore.__set__('appContext', {
                Db: sinon.stub().returns(database)
            });

            rulesStore.Update('rule1', updatedRule, function(err, result) {
                chai.expect(err).to.not.exist;
                chai.expect(result).to.equal(updatedRule);
                chai.expect(result.value).to.deep.equal({ enabled: true });
                sinon.assert.calledOnce(collection.findOneAndUpdate);
                chai.expect(collection.findOneAndUpdate.firstCall.args[2]).to.include({
                    upsert: false,
                    returnDocument: 'after'
                });
                done();
            });
        });

        it('should return NotFoundRule when no document was updated', function(done) {
            var collection = {
                    findOneAndUpdate: sinon.stub().resolves(null)
                },
                database = {
                    collection: sinon.stub().returns(collection)
                };

            rulesStore.__set__('myutils', {
                collectionExists: function(db, name, callback) {
                    callback(true);
                },
                logErrorIf: sinon.stub(),
                firstChars: sinon.stub().returns('')
            });
            rulesStore.__set__('appContext', {
                Db: sinon.stub().returns(database)
            });

            rulesStore.Update('missing-rule', {}, function(err, result) {
                chai.expect(err).to.be.instanceOf(rulesStore.errors.NotFoundRule);
                chai.expect(result).to.equal(null);
                done();
            });
        });

        it('should pass MongoDB errors to the callback', function(done) {
            var expectedError = new Error('update failed'),
                collection = {
                    findOneAndUpdate: sinon.stub().rejects(expectedError)
                },
                database = {
                    collection: sinon.stub().returns(collection)
                };

            rulesStore.__set__('myutils', {
                collectionExists: function(db, name, callback) {
                    callback(true);
                },
                logErrorIf: sinon.stub(),
                firstChars: sinon.stub().returns('')
            });
            rulesStore.__set__('appContext', {
                Db: sinon.stub().returns(database)
            });

            rulesStore.Update('rule1', {}, function(err) {
                chai.expect(err).to.equal(expectedError);
                done();
            });
        });
    });
});
