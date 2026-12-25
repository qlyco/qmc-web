// qmc waits until one of the two files is there.
export async function download(url, contentPath, errorPath) {
  FS.mkdirTree("/downloads")

  try {
    const answer = await fetch(url)

    if (!answer.ok) {
      FS.writeFile(errorPath, String(answer.status))
      return
    }

    FS.writeFile(contentPath, new Uint8Array(await answer.arrayBuffer()))
  } catch {
    FS.writeFile(errorPath, "0")
  }
}
