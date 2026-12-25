export async function loadText(path) {
  const answer = await fetch(path)
  const text = answer.ok ? await answer.text() : ""

  // Some hosts send a web page instead of an error when a file is missing.
  return text.startsWith("<") ? "" : text
}

// A web page can't look into a folder, so manifest.json lists the files of the game.
export async function loadLaunchFiles(hasSources) {
  const folder = (await loadText("launch.txt")).trim()

  if (folder === "") {
    return []
  }

  const text = await loadText(folder + "/manifest.json")

  // The game can also be a package from sources.txt.
  if (text === "" && hasSources) {
    return [{ path: "/launch.txt", content: folder }]
  }

  const game = text === "" ? {} : JSON.parse(text)

  if (!game.files) {
    throw new Error(folder + ": not a package")
  }

  const files = await Promise.all(game.files.map(async function (name) {
    const file = await fetch(folder + "/" + name.split("/").map(encodeURIComponent).join("/"))

    if (!file.ok) {
      throw new Error(folder + "/" + name + " is missing")
    }

    return { path: "/mnt/" + name, content: new Uint8Array(await file.arrayBuffer()) }
  }))

  return [{ path: "/launch.txt", content: "mnt" }, ...files]
}
