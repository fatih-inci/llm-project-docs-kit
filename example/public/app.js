// Sends the payment with one Idempotency-Key per page load, so a double click pays once.
const key = crypto.randomUUID();
const form = document.getElementById("pay");
const status = document.getElementById("status");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = form.querySelector("button");
  button.disabled = true;
  status.className = "status";
  status.textContent = "Paying…";
  try {
    const response = await fetch("/payments", {
      method: "POST",
      headers: { "content-type": "application/json", "idempotency-key": key },
      body: JSON.stringify({ orderId: document.getElementById("order").textContent, amount: Number(form.amount.value) }),
    });
    const payment = await response.json();
    if (!response.ok) throw new Error(payment.error ?? `HTTP ${response.status}`);
    status.className = "status ok";
    status.textContent = `Paid. Payment ${payment.id}`;
  } catch (error) {
    status.className = "status error";
    status.textContent = `Payment failed: ${error.message}`;
  } finally {
    button.disabled = false;
  }
});
