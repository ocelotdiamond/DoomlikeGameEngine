const fs = require('fs');
const http = require('http');
const readline = require('readline');

let config = {};

try {
    config = JSON.parse(fs.readFileSync('config.json'));
} catch (err) {
    console.log('\x1b[31mInvalid config, proceeding\x1b[0m');
    config = {};
}

const waitForRequest = config.waitForRequest ?? true;
const port = config.port ?? 8000; 
const maxFileDepth = config.maxFileTraceDepth ?? 64;
const exposedFolder = config.exposedFolder ?? './public';
const homeFile = config.homeFile ?? 'index.html';
const debounceUpdateDelay = config.debounceUpdateDelay ?? 50;
const noFileText = config.noFileText ?? 'Error 404';
const availableMimeTypes = config.mimeTypes ?? {};

const fileTypes = Object.keys(availableMimeTypes);
const mimeTypes = fileTypes.map(type => availableMimeTypes[type]);

const interface = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
});

/**
 * @type {string[]}
 */
const fileNames = [];
/**
 * @type {NonSharedBuffer[]}
 */
const fileData = [];
/**
 * @type {boolean[]}
 */
const upToDate = [];
/**
 * @type {string[]}
 */
const directories = [];

function indexFiles(directory, depth) {
    const files = fs.readdirSync(exposedFolder + directory);
    
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const filePath = directory + '/' + file;
        const fullPath = exposedFolder + filePath;
        if (fs.lstatSync(fullPath).isDirectory()) {
            if (depth >= maxFileDepth) {continue;}

            directories.push(filePath.substring(Math.min(1, filePath.length)));

            indexFiles(filePath, depth + 1);
        } else {
            fileNames.push(filePath.substring(Math.min(1, filePath.length)));
            upToDate.push(!waitForRequest);
            if (waitForRequest) {
                fileData.push('');
            } else {
                fileData.push(fs.readFileSync(fullPath));
            }
        }
    }
}

function setupWatcher() {
    return fs.watch(exposedFolder, {
        recursive: true
    }, (type, file) => {
        file = file.replaceAll('\\', '/');
        const filePath = exposedFolder + '/' + file;
        if (type === 'rename') {
            const directoryIndex = directories.indexOf(file);
            if (fs.existsSync(filePath)) {
                if (fs.lstatSync(filePath).isDirectory()) {
                    directories.push(file);
                    indexFiles('/' + file, 0);
                } else {
                    fileNames.push(file);
                    upToDate.push(!waitForRequest);
                    if (waitForRequest) {
                        fileData.push('');
                    } else {
                        fileData.push(fs.readFileSync(filePath));
                    }
                }
            } else {
                if (directoryIndex < 0) {
                    for (let i = 0; i < fileNames.length; i++) {
                        if (file === fileNames[i]) {
                            fileNames.splice(i, 1);
                            fileData.splice(i, 1);
                            upToDate.splice(i, 1);
                            break;
                        }
                    }
                } else {
                    for (let i = 0; i < directories.length; i++) {
                        const directory = directories[i];
                        if (directory === file || directory.startsWith(file + '/')) {
                            directories.splice(i, 1);
                            i--;
                        }
                    }

                    for (let i = 0; i < fileNames.length; i++) {
                        const fileName = fileNames[i];
                        if (fileName.startsWith(file + '/')) {
                            fileNames.splice(i, 1);
                            fileData.splice(i, 1);
                            upToDate.splice(i, 1);
                            i--;
                        }
                    }
                }
            }
        } else {
            const fileNameIndex = fileNames.indexOf(file);
            if (fileNameIndex >= 0) {
                if (!waitForRequest) {
                    debounceFileChanges(file, () => {
                        fileData[fileNameIndex] = fs.readFileSync(filePath);
                    });
                } else {
                    upToDate[fileNameIndex] = false;
                }
            }
        }
    });
}

function printFileInfo() {
    const sizeSuffixes = ['B ', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
    const oversizeSuffix = '??';
    const defaultNameString = 'Name';
    const defaultSizeString = 'Size';
    const defaultLineString = 'Lines';
    const totalString = 'Total (' + fileNames.length + ' files)';

    const sizes = [];
    const lines = [];

    let totalSize = 0;
    let totalLines = 0;

    let maxNameLength = Math.max(defaultNameString.length, totalString.length);
    let maxSizeLength = defaultSizeString.length;
    for (let i = 0; i < fileNames.length; i++) {
        if (!upToDate[i]) {
            upToDate[i] = true;
            fileData[i] = fs.readFileSync(exposedFolder + '/' + fileNames[i]);
        }

        maxNameLength = Math.max(maxNameLength, fileNames[i].length);

        const sizeDenomination = Math.floor(Math.log2(fileData[i].length) / 10); // log base 1024
        const sizeString = (fileData[i].length / 1024 ** sizeDenomination).toFixed(2) + ' ' + (sizeDenomination < sizeSuffixes.length ? sizeSuffixes[sizeDenomination] : oversizeSuffix);
        sizes.push(sizeString);
        maxSizeLength = Math.max(maxSizeLength, sizeString.length);
        totalSize += fileData[i].length;

        const separated = fileNames[i].split('.');
        const fileType = separated[separated.length - 1];
        const typeIndex = fileTypes.indexOf(fileType);
        if (typeIndex >= 0 && mimeTypes[typeIndex].plaintext) {
            const lineCount = fileData[i].toString().match(/\r?\n/g).length + 1;
            const lineStr = `${lineCount}`;
            lines.push(lineStr);
            totalLines += lineCount;
        } else {
            lines.push('');
        }
    }

    const totalSizeDenomination = Math.floor(Math.log2(totalSize) / 10); // log base 1024
    const totalSizeString = (totalSize / 1024 ** totalSizeDenomination).toFixed(1) + ' ' + (totalSizeDenomination < sizeSuffixes.length ? sizeSuffixes[totalSizeDenomination] : oversizeSuffix);

    maxSizeLength = Math.max(maxSizeLength, totalSizeString.length);

    const totalLineString = `${totalLines}`;
    const maxLineLength = Math.max(totalLineString.length, defaultLineString.length);

    // This uses box drawing characters, not ascii. See https://en.wikipedia.org/wiki/Box-drawing_characters for a reference.
    let str = '┌' + ''.padEnd(maxNameLength + 2, '─') + '┬' + ''.padEnd(maxSizeLength + 2, '─') + '┬' + ''.padEnd(maxLineLength + 2, '─') + '┐\n';
    str += '│ ' + defaultNameString.padEnd(maxNameLength) + ' │ ' + defaultSizeString.padEnd(maxSizeLength) + ' │ ' + defaultLineString.padEnd(maxLineLength) + ' │\n';
    str += '├' + ''.padEnd(maxNameLength + 2, '─') + '┼' + ''.padEnd(maxSizeLength + 2, '─') + '┼' + ''.padEnd(maxLineLength + 2, '─') + '┤\n';

    for (let i = 0; i < fileNames.length; i++) {
        str += '│ ' + fileNames[i].padEnd(maxNameLength) + ' │ ' + sizes[i].padStart(maxSizeLength) + ' │ ' + lines[i].padStart(maxLineLength) + ' │\n';
    }

    str += '├' + ''.padEnd(maxNameLength + 2, '─') + '┼' + ''.padEnd(maxSizeLength + 2, '─') + '┼' + ''.padEnd(maxLineLength + 2, '─') + '┤\n';
    str += '│ ' + totalString.padEnd(maxNameLength) + ' │ ' + totalSizeString.padStart(maxSizeLength) + ' │ ' + totalLineString.padStart(maxLineLength) + ' │\n';
    str += '└' + ''.padEnd(maxNameLength + 2, '─') + '┴' + ''.padEnd(maxSizeLength + 2, '─') + '┴' + ''.padEnd(maxLineLength + 2, '─') + '┘';

    console.log(str);
}

/**
 * @param {string} prompt 
 * @returns {Promise<string>}
 */
async function getAnswer(prompt) {
    return await new Promise(resolve => {
        interface.question(prompt, answer => {
            resolve(answer);
        })
    });
}

/**
 * @param {string[]} args 
 */
function cat(args) {
    let update = false;
    let filePath = null;
    for (let i = 1; i < args.length; i++) {
        if (args[i].toLowerCase() === '-r') {
            update = true;
        } else if (filePath !== null) {
            filePath += ' ' + args[i];
        } else {
            filePath = args[i];
        }
    }

    if (filePath === null) {
        console.log('\x1b[91mInvalid usage.\x1b[0m Correct usage is "cat \x1b[90m(-r)\x1b[0m [path]"');
        return;
    }

    filePath = filePath.replaceAll('\\', '/').replaceAll('"', '');

    const fileIndex = fileNames.indexOf(filePath);
    if (fileIndex < 0) {
        console.log(`\x1b[91mFile "${filePath}" not found\x1b[0m`);
    } else {
        if (update && !upToDate[fileIndex]) {
            upToDate[fileIndex] = true;
            fileData[fileIndex] = fs.readFileSync(exposedFolder + '/' + fileNames[fileIndex]);
        }

        console.log(fileData[fileIndex].toString());
    }
}

function printHelpInfo() {
    const commands = {
        'cat \x1b[90m(-r)\x1b[0m [path]': 'Prints the data of the file at path, with optional file refreshing',
        'clear': 'Clears the console',
        'help': 'Lists information on usable commands',
        'list': 'Lists information about the project files',
        'size': 'Alias for list',
        'stop': 'Stops the server',
        'quit': 'Alias for stop'
    };
    let maxCmdLength = 0;
    for (const i in commands) {
        maxCmdLength = Math.max(maxCmdLength, i.length);
    }
    let commandStr = 'Valid commands are:';
    for (const i in commands) {
        commandStr += '\n\t' + i.padEnd(maxCmdLength) + ' ⟶ ' + commands[i]; // Uses a unicode arrow
    }
    console.log(commandStr);
}

async function commandLoop() {
    while (true) {
        const answer = await getAnswer('>>> ');
        const segments = answer.split(' ');

        switch (segments[0].toLowerCase()) {
            case '':
                break;
            case 'stop':
            case 'quit':
                watcher.close();
                server.close();
                process.exit();
            case 'list':
            case 'size':
                printFileInfo();
                break;
            case 'cat':
                cat(segments);
                break;
            case 'clear':
                console.clear();
                break;
            case 'help':
                printHelpInfo();
                break;
            default:
                console.log('\x1b[91mInvalid command\x1b[0m (Try typing "help" if stuck)');
        }
    }
}

/**
 * @type {Object<string, NodeJS.Timeout>}
 */
const fileTimeouts = {};

/**
 * @param {string} file 
 * @param {() => void} callback 
 */
function debounceFileChanges(file, callback) {
    if (typeof(fileTimeouts[file]) !== 'undefined') {
        fileTimeouts[file].close();
    }
    fileTimeouts[file] = setTimeout(() => {
        delete fileTimeouts[file];
        callback()
    }, debounceUpdateDelay);
}

indexFiles('', 0);
const watcher = setupWatcher();

const server = http.createServer(function (req, res) {
    let url = req.url ?? '';

    url = url.replaceAll('\\', '/');

    if (url === '/') {
        url = homeFile;
    } else {
        url = url.substring(Math.min(1, url.length));
    }

    const index = fileNames.indexOf(url);

    if (index >= 0) {
        const headers = {};

        const separated = url.split('.');
        const fileType = separated[separated.length - 1];
        const typeIndex = fileTypes.indexOf(fileType);
        if (typeIndex >= 0) {
            headers['Content-Type'] = mimeTypes[typeIndex].value;
        }

        if (!upToDate[index]) {
            upToDate[index] = true;
            fileData[index] = fs.readFileSync(exposedFolder + '/' + fileNames[index]);
        }

        res.writeHead(200, headers);
        res.write(fileData[index]);
    } else {
        res.writeHead(404);
        res.write(noFileText);
    }

    res.end();
}).listen(port);

console.log(`Listening on port \x1b[33m${port}\x1b[0m\nGo to \x1b[4;94mhttp://localhost:${port}/\x1b[0m to view.`); 

commandLoop();