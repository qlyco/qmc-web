function readFile(entry) {
  return new Promise((resolve, reject) => entry.file(resolve, reject))
}

function readSomeEntries(reader) {
  return new Promise((resolve, reject) => reader.readEntries(resolve, reject))
}

async function readEntry(entry, folder) {
  const path = `${folder}/${entry.name}`

  if (entry.isFile) {
    const file = await readFile(entry)
    return [{ path, content: new Uint8Array(await file.arrayBuffer()) }]
  }

  const found = [{ path }]
  const reader = entry.createReader()
  let entries = await readSomeEntries(reader)

  // The browser gives the files of a big folder in several parts.
  while (entries.length > 0) {
    for (const child of entries) {
      found.push(...await readEntry(child, path))
    }

    entries = await readSomeEntries(reader)
  }

  return found
}

export async function dropFiles(event) {
  event.preventDefault()
  event.stopImmediatePropagation()

  const entries = [...event.dataTransfer.items].map((item) => item.webkitGetAsEntry()).filter(Boolean)
  const found = await Promise.all(entries.map((entry) => readEntry(entry, "/dropped")))

  if (!window.FS || entries.length === 0) {
    return
  }

  FS.mkdirTree("/dropped")

  // qmc looks into this folder in every frame and copies the files to its current folder.
  for (const { path, content } of found.flat()) {
    if (content) {
      FS.writeFile(path, content)
    } else {
      FS.mkdirTree(path)
    }
  }
}
