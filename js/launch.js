async function loadText(path) {
	const answer = await fetch(path);
	const text = answer.ok ? await answer.text() : "";

	// Some hosts send a web page instead of an error when a file is missing.
	return text.startsWith("<") ? "" : text;
}

// A web page can't look into a folder, so manifest.json lists its files.
async function loadFolder(folder) {
	const { files } = JSON.parse(
		(await loadText(folder + "/manifest.json")) || "{}",
	);

	if (!files) {
		throw new Error(folder + ": not a package");
	}

	return Promise.all(
		files.map(async function (name) {
			const path = folder + "/" + name;
			const file = await fetch(
				path.split("/").map(encodeURIComponent).join("/"),
			);

			if (!file.ok) {
				throw new Error(path + " is missing");
			}

			return { path, content: new Uint8Array(await file.arrayBuffer()) };
		}),
	);
}

// Without its files, qmc shows that the folder was not found.
async function tryLoadFolder(folder) {
	try {
		return await loadFolder(folder);
	} catch (error) {
		console.error(error);
		return [];
	}
}

// Returns mount.txt, launch.txt and all files of the mounted folders.
export async function loadLaunchFiles() {
	const [mounts, commands] = await Promise.all([
		loadText("mount.txt"),
		loadText("launch.txt"),
	]);
	const folders = mounts
		.split("\n")
		.map((line) => line.trim())
		.filter(Boolean);
	const files = await Promise.all(folders.map(tryLoadFolder));
	const texts = [
		{ path: "mount.txt", content: mounts },
		{ path: "launch.txt", content: commands },
	];

	return [...texts.filter((text) => text.content !== ""), ...files.flat()];
}
