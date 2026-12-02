import { verifyPQOpening } from "./pq-opening-verifier.mjs";
const button = document.querySelector("#verify");
const result = document.querySelector("#result");
button.addEventListener("click", async () => {
  button.disabled = true;
  result.className = "";
  result.textContent = "Verifying both blockchains...";
  try {
    const response = await fetch("./pq-certificates.json");
    if (!response.ok) throw new Error("Reference unavailable");
    const refs = await response.json();
    const data = await verifyPQOpening("UVhHefLvVrmOtIp5b0r9NQ", Object.values(refs)[0]);
    result.className = "verified";
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = "Technical evidence";
    const pre = document.createElement("pre");
    pre.textContent = JSON.stringify(data, null, 2);
    details.append(summary, pre);
    result.textContent = "Certificate verified ✓";
    const explanation = document.createElement("p");
    explanation.textContent = "Finalized Ethereum opening confirmed. Matching QoreChain certificate and hybrid signature network attestation confirmed.";
    result.append(explanation, details);
  } catch (error) {
    result.className = error.code === "PQ_VERIFICATION_FAILED" ? "failed" : "unavailable";
    result.textContent = error.code === "PQ_VERIFICATION_FAILED" ? "Certificate verification failed." : "Verification temporarily unavailable. Please try again.";
    console.warn(error);
  } finally {
    button.disabled = false;
  }
});
