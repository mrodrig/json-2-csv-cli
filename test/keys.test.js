'use strict';

const assert = require('node:assert/strict'),
    { execFileSync } = require('node:child_process'),
    fs = require('node:fs'),
    os = require('node:os'),
    path = require('node:path'),
    { test } = require('node:test');

function convert(t, command, input, ...args) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'converter-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    const file = path.join(dir, command === 'json2csv' ? 'input.json' : 'input.csv');
    fs.writeFileSync(file, input);
    const cli = path.join(__dirname, '..', 'bin', command + '.js');
    return execFileSync(process.execPath, [cli, file, ...args], { encoding: 'utf8', stdio: 'pipe', timeout: 10000 });
}

const report = JSON.stringify([{ id: 1, file: 'search.js', deltaBytes: 1100, internal: true }]);

test('json2csv --keys selects columns in the requested order', t => {
    const csv = convert(t, 'json2csv', report, '--keys', 'deltaBytes,file');
    assert.deepEqual(csv.trimEnd().split(/\r?\n/), ['deltaBytes,file', '1100,search.js']);
});

test('json2csv --exclude-keys excludes key names without treating each letter as a prefix', t => {
    const csv = convert(t, 'json2csv', report, '--exclude-keys', 'id,internal');
    assert.deepEqual(csv.trimEnd().split(/\r?\n/), ['file,deltaBytes', 'search.js,1100']);
});

test('csv2json -k does not include substrings of selected keys', t => {
    const json = convert(t, 'csv2json', 'job,jobId,file\ncompile,build1,search.js', '-k', 'jobId,file');
    assert.deepEqual(JSON.parse(json), [{ jobId: 'build1', file: 'search.js' }]);
});

test('json2csv refuses empty exclusion keys before writing the output', t => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'saved-csv-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    const output = path.join(dir, 'report.csv');
    fs.writeFileSync(output, 'previous report');

    for (const keys of ['id,', ',id', 'id,,file', '']) {
        assert.throws(() => convert(t, 'json2csv', report, '-o', output, '--exclude-keys', keys),
            error => error.status === 1 && error.stdout === '' && /--exclude-keys/.test(error.stderr));
        assert.equal(fs.readFileSync(output, 'utf8'), 'previous report');
    }
});
