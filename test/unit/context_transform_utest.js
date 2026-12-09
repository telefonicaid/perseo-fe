'use strict';

const assert = require('assert');
const utils = require('../../lib/myutils');
const rewire = require('rewire');

describe('EPL context insertion', function() {
    const rule = { name: 'test', service: 'tenant', subservice: '/path' };
    const cases = [
        ['select * from iotEvent', 'context ctxt$tenant$path select * from iotEvent'],
        ['SELECT * from iotEvent', 'context ctxt$tenant$path SELECT * from iotEvent'],
        [
            'expression x { 1 } select * from iotEvent',
            'expression x { 1 }  context ctxt$tenant$path select * from iotEvent'
        ],
        [
            'select x from (select y from iotEvent)',
            'select x from ( context ctxt$tenant$path select x from (select y from iotEvent)'
        ],
        ['insert into Out select * from iotEvent', 'context ctxt$tenant$path insert into Out select * from iotEvent'],
        [
            'expression x insert into Out select * from iotEvent',
            'expression x  context ctxt$tenant$path insert into Out select * from iotEvent'
        ],
        ['expression x select * from iotEvent insert into Out', 'context ctxt$tenant$path insert into Out'],
        ['select\n* from iotEvent', 'context ctxt$tenant$path select * from iotEvent']
    ];
    cases.forEach(function(testCase) {
        it('preserves context insertion for ' + testCase[0], function() {
            assert.strictEqual(utils.ruleWithContext(Object.assign({}, rule, { text: testCase[0] })), testCase[1]);
            assert.strictEqual(
                utils.ruleWithContextTimedRule(Object.assign({}, rule, { text: testCase[0] })),
                testCase[1].replace('ctxt$tenant$path', 'timedRctxt$tenant$path')
            );
        });
    });
});

describe('Text preceding SELECT and INSERT', function() {
    const internalUtils = rewire('../../lib/myutils');
    const cases = [
        '',
        'select ',
        'select select ',
        ' SELECT ',
        'xselect select ',
        'insert insert ',
        'prefixinsert ',
        'prefix\u2028select ',
        'prefix\u2028select select ',
        'prefix\u2029insert insert ',
        'prefix\r\nselect x insert ',
        'prefix without either keyword'
    ];

    [['matchTextBeforeSelect', /.+?(?=\bselect )/i], ['matchTextBeforeInsert', /.+?(?=\insert )/i]].forEach(function(
        testCase
    ) {
        const match = internalUtils.__get__(testCase[0]);
        cases.forEach(function(text) {
            it('matches the original ' + testCase[0] + ' behavior for ' + JSON.stringify(text), function() {
                const expected = text.match(testCase[1]);
                const actual = match(text);
                assert.strictEqual(actual && actual[0], expected && expected[0]);
            });
        });
    });
});
