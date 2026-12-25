import { downloadZip } from "./client-zip/index.js"
import { hasDisk, mountDisk, readDisk } from "./disk.js"
import { download } from "./download.js"
import { dropFiles } from "./drop.js"
import { loadLaunchFiles, loadText } from "./launch.js"

const canvas = document.getElementById("canvas")
const menu = document.getElementById("menu")
const power = document.getElementById("power")
const exportDisk = document.getElementById("export")
let startFiles = []
let diskFolder = "/disk"

function writeStartFiles() {
  for (const { path, content } of startFiles) {
    FS.mkdirTree(path.slice(0, path.lastIndexOf("/")))
    FS.writeFile(path, content)
  }
}

// qmc.js needs this name, and qmc calls the other two.
window.Module = { canvas, preRun: [() => mountDisk(diskFolder), writeStartFiles] }
window.download = download
window.turnOff = () => FS.syncfs(false, () => location.reload())

window.addEventListener("dragover", (event) => event.preventDefault())
window.addEventListener("drop", async function (event) {
  await dropFiles(event)
  canvas.focus()
}, true)

exportDisk.addEventListener("click", async function () {
  const link = document.createElement("a")
  const zip = await downloadZip(await readDisk(diskFolder)).blob()

  link.href = URL.createObjectURL(zip)
  link.download = "disk.zip"
  link.click()
})

// Browsers only allow sound and keyboard focus after a click.
power.addEventListener("click", function () {
  menu.hidden = true
  canvas.focus()

  const script = document.createElement("script")
  script.src = "qmc.js"
  document.body.append(script)
})

loadText("sources.txt").then(async function (sources) {
  const files = await loadLaunchFiles(sources !== "")

  startFiles = [...files, { path: "/sources.txt", content: sources }]

  if (files.length > 0) {
    // Every game gets its own disk, also when several games are on the same website.
    diskFolder = "/disk" + location.pathname.replace(/index\.html$/, "").replaceAll("/", "-")
    Module.arguments = [diskFolder]
    power.textContent = "Play"
  } else {
    exportDisk.hidden = !await hasDisk(diskFolder)
  }

  power.hidden = false
}).catch(function (error) {
  console.error(error)
  power.textContent = error.message
  power.hidden = false
})
