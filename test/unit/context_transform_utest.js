/*
 * Copyright 2016 Telefonica Investigación y Desarrollo, S.A.U
 *
 * This file is part of perseo-fe
 *
 * perseo-fe is free software: you can redistribute it and/or
 * modify it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the License,
 * or (at your option) any later version.
 *
 * perseo-fe is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 * See the GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public
 * License along with perseo-fe.
 * If not, see http://www.gnu.org/licenses/.
 *
 * For those usages not covered by the GNU Affero General Public License
 * please contact with::[contacto@tid.es]
 */

'use strict';

const assert = require('assert');
const execFileSync = require('child_process').execFileSync;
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

describe('Long rule context insertion', function() {
    const padding = 'x'.repeat(200000);
    const cases = [
        {
            name: 'no SELECT',
            text: 'insert into Out ' + padding,
            result: 'insert into Out ' + padding
        },
        {
            name: 'SELECT after a Unicode line separator',
            text: '\u2028select ' + padding,
            result: 'select ' + padding
        },
        {
            name: 'INSERT after SELECT and a long prefix',
            text: 'expression ' + padding + ' select * from iotEvent insert into Out',
            result: 'insert into Out'
        }
    ];
    const script = [
        'const fs = require("fs");',
        'const utils = require(process.argv[1]);',
        'const rule = JSON.parse(fs.readFileSync(0, "utf8"));',
        'process.stdout.write(JSON.stringify([utils.ruleWithContext(rule), utils.ruleWithContextTimedRule(rule)]));'
    ].join('\n');

    cases.forEach(function(testCase) {
        it('completes for ' + testCase.name, function() {
            const rule = { name: 'test', service: 'tenant', subservice: '/path', text: testCase.text };
            const output = execFileSync(process.execPath, ['-e', script, require.resolve('../../lib/myutils')], {
                input: JSON.stringify(rule),
                encoding: 'utf8',
                timeout: 10000,
                maxBuffer: 1024 * 1024
            });
            assert.deepStrictEqual(JSON.parse(output), [
                'context ctxt$tenant$path ' + testCase.result,
                'context timedRctxt$tenant$path ' + testCase.result
            ]);
        }).timeout(15000);
    });
});
