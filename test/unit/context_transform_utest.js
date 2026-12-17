'use strict';

const assert = require('assert');
const utils = require('../../lib/myutils');

describe('EPL context insertion', function() {
    const rule = { name: 'test', service: 'tenant', subservice: '/path' };
    const cases = [
        ['select * from iotEvent', 'context ctxt$tenant$path select * from iotEvent'],
        ['SELECT * from iotEvent', 'context ctxt$tenant$path SELECT * from iotEvent'],
        ['expression x { 1 } select * from iotEvent', 'expression x { 1 }  context ctxt$tenant$path select * from iotEvent'],
        ['select x from (select y from iotEvent)', 'select x from ( context ctxt$tenant$path select x from (select y from iotEvent)'],
        ['insert into Out select * from iotEvent', 'context ctxt$tenant$path insert into Out select * from iotEvent'],
        ['select\n* from iotEvent', 'context ctxt$tenant$path select * from iotEvent']
    ];
    cases.forEach(function(testCase) {
        it('preserves context insertion for ' + testCase[0], function() {
            assert.strictEqual(utils.ruleWithContext(Object.assign({}, rule, { text: testCase[0] })), testCase[1]);
            assert.strictEqual(utils.ruleWithContextTimedRule(Object.assign({}, rule, { text: testCase[0] })),
                testCase[1].replace('ctxt$tenant$path', 'timedRctxt$tenant$path'));
        });
    });
});
