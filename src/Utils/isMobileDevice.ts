// The main pointer is a finger and there is no hover: phones and tablets, iPadOS included
// (its user agent looks like a Mac's). The cabinet and computers have a mouse or a stick.
export default function isMobileDevice(): boolean {
  return window.matchMedia("(pointer: coarse) and (hover: none)").matches;
}
