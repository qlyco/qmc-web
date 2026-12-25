const PLACEHOLDER = " "

const keys = document.getElementById("keys")
const modifiers = keys.querySelectorAll("[data-modifier]")
const right = document.getElementById("right")
const canvas = document.getElementById("canvas")
const keyboard = document.getElementById("keyboard")
const text = document.getElementById("text")
const heldButtons = new Map()
const activeModifiers = new Set()
let isRightOn = false
let rightFinger = null

function toCode(key) {
  if (/^[a-z]$/i.test(key)) {
    return "Key" + key.toUpperCase()
  }

  if (/^\d$/.test(key)) {
    return "Digit" + key
  }

  return { " ": "Space", Control: "ControlLeft", Alt: "AltLeft" }[key] ?? key
}

function sendKey(type, key) {
  const keyCode = key.length === 1 ? key.toUpperCase().charCodeAt(0) : 0
  const ctrlKey = activeModifiers.has("Control")
  const altKey = activeModifiers.has("Alt")
  const options = { key, code: toCode(key), keyCode, ctrlKey, altKey, bubbles: true, cancelable: true }

  window.dispatchEvent(new KeyboardEvent(type, options))
}

function toggleModifier(button) {
  const key = button.dataset.modifier

  if (activeModifiers.delete(key)) {
    sendKey("keyup", key)
  } else {
    activeModifiers.add(key)
    sendKey("keydown", key)
  }

  button.classList.toggle("on", activeModifiers.has(key))
}

// Ctrl and Alt are only for one key, like in Termux.
function releaseKey(key) {
  sendKey("keyup", key)

  for (const button of modifiers) {
    if (activeModifiers.has(button.dataset.modifier)) {
      toggleModifier(button)
    }
  }
}

// A letter is also text, not only a key.
function startKey(key) {
  sendKey("keydown", key)

  if (key.length === 1 && activeModifiers.size === 0) {
    const charCode = key.codePointAt(0)
    window.dispatchEvent(new KeyboardEvent("keypress", { key, charCode, keyCode: charCode, bubbles: true }))
  }
}

function pressKey(key) {
  startKey(key)
  releaseKey(key)
}

function holdButton(finger, button) {
  const oldButton = heldButtons.get(finger)

  if (button === oldButton) {
    return
  }

  if (oldButton) {
    oldButton.classList.remove("on")
    heldButtons.delete(finger)
    releaseKey(oldButton.dataset.key)
  }

  if (button) {
    button.classList.add("on")
    heldButtons.set(finger, button)
    startKey(button.dataset.key)
  }
}

keys.addEventListener("pointerdown", function (event) {
  event.preventDefault()
  holdButton(event.pointerId, event.target.closest("[data-key]"))
})

// A finger can slide from one key to the next.
keys.addEventListener("pointermove", function (event) {
  if (heldButtons.has(event.pointerId)) {
    const target = document.elementFromPoint(event.clientX, event.clientY)
    holdButton(event.pointerId, target?.closest("[data-key]") ?? heldButtons.get(event.pointerId))
  }
})

keys.addEventListener("pointerup", (event) => holdButton(event.pointerId, null))
keys.addEventListener("pointercancel", (event) => holdButton(event.pointerId, null))

for (const button of modifiers) {
  button.addEventListener("click", () => toggleModifier(button))
}

function setRight(isOn) {
  isRightOn = isOn
  right.classList.toggle("on", isOn)
}

right.addEventListener("click", () => setRight(!isRightOn))

// After Menu, the next finger on the picture is the right mouse button.
function useRightButton(event) {
  if (event.type === "pointerdown" && isRightOn && event.target === canvas) {
    rightFinger = event.pointerId
    setRight(false)
  }

  if (event.pointerId !== rightFinger || event.pointerType !== "touch") {
    return
  }

  const isMove = event.type === "pointermove"
  const isUp = event.type === "pointerup" || event.type === "pointercancel"
  const { clientX, clientY } = event
  const button = { pointerType: "mouse", button: isMove ? -1 : 2, buttons: isUp ? 0 : 2 }

  event.stopImmediatePropagation()
  canvas.dispatchEvent(new PointerEvent(isUp ? "pointerup" : event.type, { ...button, clientX, clientY, bubbles: true }))

  if (isUp) {
    rightFinger = null
  }
}

for (const type of ["pointerdown", "pointermove", "pointerup", "pointercancel"]) {
  window.addEventListener(type, useRightButton, true)
}

// Phones only show their keyboard for a text field. In a password field, it does not suggest words.
// It may still be the active field after the keyboard was closed, so blur() comes first.
keyboard.addEventListener("click", function () {
  text.value = PLACEHOLDER
  text.blur()
  text.focus()
})

for (const type of ["keydown", "keypress", "keyup"]) {
  text.addEventListener(type, function (event) {
    event.stopPropagation()

    if (type === "keydown" && event.key === "Enter") {
      event.preventDefault()
      pressKey("Enter")
    }
  })
}

// Most phone keyboards don't say which key it was, so this reads the text. The placeholder is there for Backspace to delete.
text.addEventListener("input", function () {
  if (text.value === "") {
    pressKey("Backspace")
  }

  for (const character of text.value.slice(PLACEHOLDER.length)) {
    pressKey(character)
  }

  text.value = PLACEHOLDER
})

// The phone's keyboard covers the page, so the page gets as small as the part that is left.
function fitPage() {
  document.body.style.height = visualViewport.height + "px"
  document.body.style.transform = `translateY(${visualViewport.offsetTop}px)`
  window.dispatchEvent(new Event("resize"))
}

export function showKeys() {
  keys.hidden = false
  visualViewport.addEventListener("resize", fitPage)
  visualViewport.addEventListener("scroll", fitPage)
}
