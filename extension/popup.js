chrome.runtime.sendMessage({ type: "balance" }, (response) => {
  const count = Math.max(0, Math.floor(Number(response?.reelPasses) || 0));
  const node = document.querySelector("#count");
  if (node) node.textContent = String(count);
});
