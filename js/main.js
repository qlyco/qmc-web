import { downloadZip } from "./client-zip/index.js";
import { hasDisk, mountDisk, readDisk } from "./disk.js";
import { download } from "./download.js";
import { dropFiles } from "./drop.js";
import { showKeys } from "./keys.js";
import { loadLaunchFiles } from "./launch.js";

const START_FOLDER = "/qmc";

const canvas = document.getElementById("canvas");
const menu = document.getElementById("menu");
const power = document.getElementById("power");
const exportDisk = document.getElementById("export");
let launchFiles = [];
let diskFolder = "/disk";

// The files are next to qmc, like on a computer.
function writeLaunchFiles() {
	FS.mkdir(START_FOLDER);
	FS.chdir(START_FOLDER);

	for (const { path, content } of launchFiles) {
		const fullPath = START_FOLDER + "/" + path;

		FS.mkdirTree(fullPath.slice(0, fullPath.lastIndexOf("/")));
		FS.writeFile(fullPath, content);
	}
}

// qmc.js needs this name, and qmc calls the other two.
window.Module = {
	canvas,
	preRun: [() => mountDisk(diskFolder), writeLaunchFiles],
};
window.download = download;
window.turnOff = () => FS.syncfs(false, () => location.reload());

window.addEventListener("dragover", (event) => event.preventDefault());
window.addEventListener(
	"drop",
	async function (event) {
		await dropFiles(event);
		canvas.focus();
	},
	true,
);

exportDisk.addEventListener("click", async function () {
	const link = document.createElement("a");
	const zip = await downloadZip(await readDisk(diskFolder)).blob();

	link.href = URL.createObjectURL(zip);
	link.download = "disk.zip";
	link.click();
});

// Browsers only allow sound and keyboard focus after a click.
power.addEventListener("click", function () {
	menu.hidden = true;
	showKeys();
	canvas.focus();

	const script = document.createElement("script");
	script.src = "qmc.js";
	document.body.append(script);
});

loadLaunchFiles().then(async function (files) {
	launchFiles = files;

	if (files.length > 0) {
		// Every page with these files gets its own disk, also when several are on the same website.
		diskFolder =
			"/disk" +
			location.pathname.replace(/index\.html$/, "").replaceAll("/", "-");
	}

	Module.arguments = [diskFolder];
	exportDisk.hidden = !(await hasDisk(diskFolder));
	power.hidden = false;
});
