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
const exposedFolder = config.exposedFolder ?? '.\\public';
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
 * @type {string[]}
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
        const filePath = directory + '\\' + file;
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
        const filePath = exposedFolder + '\\' + file;
        if (type === 'rename') {
            const directoryIndex = directories.indexOf(file);
            if (fs.existsSync(filePath)) {
                if (fs.lstatSync(filePath).isDirectory()) {
                    directories.push(file);
                    indexFiles('\\' + file, 0);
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
                        if (directory === file || directory.startsWith(file + '\\')) {
                            directories.splice(i, 1);
                            i--;
                        }
                    }

                    for (let i = 0; i < fileNames.length; i++) {
                        const fileName = fileNames[i];
                        if (fileName.startsWith(file + '\\')) {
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

    // replaceAll wasn't working for some inane reason
    for (let i = 0; i < url.length; i++) {
        if (url.charAt(i) === '/') {
            url = url.substring(0, i) + '\\' + url.substring(i + 1);
        }
    }

    if (url === '\\') {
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
            headers['Content-Type'] = mimeTypes[typeIndex];
        }

        if (!upToDate[index]) {
            upToDate[index] = true;
            fileData[index] = fs.readFileSync(exposedFolder + '\\' + fileNames[index]);
        }

        res.writeHead(200, headers);
        res.write(fileData[index]);
    } else {
        res.writeHead(404);
        res.write(noFileText);
    }

    res.end();
}).listen(port);

console.log(`Listening on port \x1b[33m${port}\x1b[0m.\nGo to \x1b[4;94mhttp://localhost:${port}/\x1b[0m to view.`); 

interface.question(
    'Press [\x1b[33mEnter\x1b[0m] to quit. ', () => {
        console.log('Closing file watcher...');
        watcher.close();
        console.log('Closing HTTP server...');
        server.close();
        console.log('Exiting process...');
        process.exit();
    }
);