// Emscripten saves the disk after changes to files, but not after a new folder.
function saveNewFolders(root) {
  const createNode = root.node_ops.mknod

  root.node_ops.mknod = function (...args) {
    IDBFS.queuePersist(root.mount)
    return createNode(...args)
  }
}

export function mountDisk(folder) {
  FS.mkdir(folder)
  // The disk lives in this browser and is saved after every change.
  const root = FS.mount(IDBFS, { autoPersist: true }, folder)
  addRunDependency("disk")
  FS.syncfs(true, function (error) {
    if (error) {
      console.error(error)
    }

    saveNewFolders(root)
    removeRunDependency("disk")
  })
}

export async function hasDisk(folder) {
  const databases = await indexedDB.databases()

  return databases.some((database) => database.name === folder)
}

function waitFor(request) {
  return new Promise(function (resolve, reject) {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

// Emscripten saves the disk as a database with the name of its folder.
export async function readDisk(folder) {
  const database = await waitFor(indexedDB.open(folder))
  const files = database.transaction("FILE_DATA").objectStore("FILE_DATA")
  const [paths, entries] = await Promise.all([waitFor(files.getAllKeys()), waitFor(files.getAll())])

  database.close()

  const items = paths.map(function (path, i) {
    const name = path.slice(folder.length + 1)
    const { contents, timestamp } = entries[i]

    // A folder has no contents.
    return {
      name,
      input: contents ? new Uint8Array(contents) : undefined,
      lastModified: isNaN(timestamp) ? new Date() : timestamp,
    }
  })

  // One broken entry would stop the whole export.
  return items.filter((item) => item.name !== "")
}
