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
const performance = require('perf_hooks').performance;
const utils = require('rewire')('../../lib/myutils');
const sizes = [1000, 5000, 10000];
const samples = 5;
const rule = { name: 'benchmark', service: 'tenant', subservice: '/path' };

function originalSelectMatch(text) {
    return text.match(/.+?(?=\bselect )/i);
}

function originalInsertMatch(text) {
    return text.match(/.+?(?=\insert )/i);
}

function measure(transform, input) {
    transform(input);
    const times = [];
    for (let i = 0; i < samples; i++) {
        const start = performance.now();
        transform(input);
        times.push(performance.now() - start);
    }
    times.sort(function(a, b) {
        return a - b;
    });
    return times[Math.floor(times.length / 2)];
}

console.log('Median milliseconds per transformation (%d samples; Node %s)', samples, process.version);
console.log('Function | Case | Rule length (chars) | Original ms | Current ms | Speedup');
for (const name of ['ruleWithContext', 'ruleWithContextTimedRule']) {
    const transform = utils[name];
    for (const size of sizes) {
        for (const scenario of [
            { name: 'single SELECT', prefix: 'select * from iotEvent', suffix: '' },
            { name: 'nested SELECT', prefix: 'select * from (select * from iotEvent)', suffix: '' },
            { name: 'no SELECT', prefix: 'insert into Out', suffix: '' },
            { name: 'INSERT after SELECT', prefix: 'expression ', suffix: ' select * from iotEvent insert into Out' }
        ]) {
            const input = Object.assign({}, rule, {
                text: `${scenario.prefix} where id = '${'x'.repeat(size)}'${scenario.suffix}`
            });
            const currentOutput = transform(input);
            const currentTime = measure(transform, input);
            const restore = utils.__set__({
                matchTextBeforeSelect: originalSelectMatch,
                matchTextBeforeInsert: originalInsertMatch
            });
            let originalTime;
            try {
                assert.strictEqual(transform(input), currentOutput, name + ': output differs from original');
                originalTime = measure(transform, input);
            } finally {
                restore();
            }
            console.log(
                '%s | %s | %d | %s | %s | %sx',
                name,
                scenario.name,
                input.text.length,
                originalTime.toFixed(3),
                currentTime.toFixed(3),
                (originalTime / currentTime).toFixed(2)
            );
        }
    }
}
