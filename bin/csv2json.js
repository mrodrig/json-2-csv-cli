#!/usr/bin/env node

'use strict';

const pkg = require('../package.json'),
    utils = require('./utils/utils'),
    { program } = require('commander');

program
    .version(pkg.version)
    .usage('<csvFile> [options]')
    .argument('<csvFile>', 'CSV file to convert')
    .option('-o, --output [output]', 'Path of output file. If not provided, then stdout will be used', utils.convertToAbsolutePath)
    .option('-t, --header-fields <names>', 'Comma-separated names for a headerless CSV', utils.constructKeysList)
    .option('-k, --keys [keys]', 'Keys of documents to convert to JSON', utils.constructKeysList)
    .option('-f, --field <delimiter>', 'Field delimiter')
    .option('-w, --wrap <delimiter>', 'Wrap delimiter')
    .option('-e, --eol <delimiter>', 'End of Line delimiter')
    .option('-b, --excel-bom', 'Excel Byte Order Mark character prepended to CSV')
    .option('-p, --prevent-csv-injection', 'Prevent CSV Injection')
    .option('-F, --trim-fields', 'Trim field values')
    .option('-H, --trim-header', 'Trim header fields')
    .parse(process.argv);

const options = program.opts();

if (options.headerFields) {
    // json-2-csv ignores keys when supplied with explicit header fields.
    if (options.keys !== undefined) {
        program.error('error: --header-fields cannot be combined with --keys');
    }
    const names = options.headerFields.map(name => name.trim());
    if (names.includes('') || new Set(names).size !== names.length) {
        program.error('error: --header-fields expects distinct, non-empty names');
    }
}

Promise.resolve({
    csv: utils.readInputFile(program.args && program.args.length && program.args[0]),
    output: options.output,
    options: {
        delimiter: {
            field: options.field,
            wrap: options.wrap,
            eol: options.eol
        },
        excelBOM: Boolean(options.excelBom),
        headerFields: options.headerFields,
        preventCsvInjection: Boolean(options.preventCsvInjection),
        trimHeaderFields: Boolean(options.trimHeader),
        trimFieldValues: Boolean(options.trimFields),
        keys: options.keys
    }
})
    .then(utils.parseInputFiles)
    .then(utils.determineConverter)
    .then(utils.performConversion)
    .then(utils.processOutput);
