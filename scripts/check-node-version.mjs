import fs from 'fs';
import path from 'path';
import url from 'url';

const color = (code, text) => `\x1b[1;${code}m${text}\x1b[0m`;
const red = text => color(31, text);
const green = text => color(32, text);
const yellow = text => color(33, text);

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const fileName = path.resolve(__dirname, '../package.json');
const pkg = loadPackageJson(fileName);
const requiredNodeVersion = pkg?.engines?.node;
const requiredMajor = Number(requiredNodeVersion?.match(/\d+/)?.[0]);
const currentMajor = Number(process.versions.node.split('.')[0]);

if (!pkg) {
    console.warn(yellow(`\nUnable to load package.json at ${fileName}\n`));
} else if (!requiredNodeVersion) {
    console.warn(
        yellow(
            'No Node version specified in package.json. For more info, please visit https://docs.npmjs.com/cli/v8/configuring-npm/package-json#engines'
        )
    );
} else if (currentMajor !== requiredMajor) {
    console.error(
        red(
            `Required Node version is ${requiredNodeVersion}, but you are using version ${process.version}.\nPlease use Node Version Manager (nvm) to switch to a compatible version.`
        )
    );
    // Exit the process with a non-zero code to indicate failure
    process.exit(1);
} else {
    console.log(green(`Node version ${process.version} is compatible 👍`));
}

function loadPackageJson(fileName) {
    try {
        const stat = fs.statSync(fileName, { throwIfNoEntry: false });
        if (stat) {
            return JSON.parse(fs.readFileSync(fileName, 'utf8'));
        }
    } catch (e) {
        console.log(e);
    }
    return null;
}
