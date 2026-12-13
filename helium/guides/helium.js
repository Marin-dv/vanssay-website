// Copy buttons: <button data-copy="id"> copies the text of #id.
document.addEventListener("click", function (e) {
  var button = e.target.closest && e.target.closest("[data-copy]");
  if (!button) return;
  var source = document.getElementById(button.getAttribute("data-copy"));
  if (!source) return;
  var label = button.getAttribute("data-label") || button.textContent;
  button.setAttribute("data-label", label);
  function say(text) {
    button.textContent = text;
    clearTimeout(button._back);
    button._back = setTimeout(function () { button.textContent = label; }, 2000);
  }
  // No clipboard (blocked or not secure): select the text, so it can still be copied by hand.
  function select() {
    var range = document.createRange();
    range.selectNodeContents(source);
    var selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    source.scrollIntoView({ block: "nearest" });
    say("Press Ctrl or Cmd + C");
  }
  if (!navigator.clipboard) return select();
  navigator.clipboard.writeText(source.textContent.trim() + "\n").then(function () { say("Copied"); }, select);
});
