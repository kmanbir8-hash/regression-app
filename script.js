const canvas = document.getElementById("regCanvas");
const ctx = canvas.getContext("2d");

let points = [];
let dragIndex = null;
const colors = ["#ff4d4d", "#4d79ff", "#33cc33", "#ffcc00", "#ff66b2"];

// Add points or select for dragging
canvas.addEventListener("mousedown", (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  // Check if clicking on existing point
  dragIndex = points.findIndex(p => Math.hypot(p.x - x, p.y - y) < 8);
  if (dragIndex === -1) {
    points.push({ x, y });
    drawCanvas();
  }
});

canvas.addEventListener("mousemove", (e) => {
  if (dragIndex !== null) {
    const rect = canvas.getBoundingClientRect();
    points[dragIndex].x = e.clientX - rect.left;
    points[dragIndex].y = e.clientY - rect.top;
    drawCanvas();
  }
});

canvas.addEventListener("mouseup", () => dragIndex = null);

// Draw points and optional curve
function drawCanvas(curve = null, isLinear = true) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Draw points
  points.forEach((p, i) => {
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(p.x, p.y, 8, 0, 2 * Math.PI);
    ctx.fill();
    ctx.strokeStyle = "#333";
    ctx.stroke();
  });

  // Draw curve if exists
  if (curve) {
    ctx.strokeStyle = isLinear ? "red" : "purple";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x < canvas.width; x++) {
      const y = curve(x);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

// Calculate MSE
function calculateMSE(model) {
  let mse = 0;
  points.forEach(p => mse += (p.y - model(p.x)) ** 2);
  return (mse / points.length).toFixed(2);
}

// Linear Regression
function fitLinear() {
  if (points.length < 2) return alert("Add at least 2 points.");

  const n = points.length;
  const sumX = points.reduce((a,p)=>a+p.x,0);
  const sumY = points.reduce((a,p)=>a+p.y,0);
  const sumXY = points.reduce((a,p)=>a+p.x*p.y,0);
  const sumX2 = points.reduce((a,p)=>a+p.x**2,0);

  const slope = (n*sumXY - sumX*sumY)/(n*sumX2 - sumX**2);
  const intercept = (sumY - slope*sumX)/n;

  const model = x => slope*x + intercept;
  drawCanvas(model, true);
  document.getElementById("mse").textContent = calculateMSE(model);
  document.getElementById("equation").textContent = `y = ${slope.toFixed(2)}x + ${intercept.toFixed(2)}`;
}

// Polynomial Regression (up to degree 5)
function fitPolynomial() {
  if (points.length < 2) return alert("Add at least 2 points.");
  const degree = parseInt(document.getElementById("degree").value);

  // Build normal equations X^T X a = X^T y
  const X = points.map(p => Array.from({length: degree+1}, (_,i)=>p.x**i));
  const Y = points.map(p=>[p.y]);

  function transpose(m) { return m[0].map((_,i)=>m.map(r=>r[i])); }
  function multiply(a,b) { return a.map(r=>b[0].map((_,i)=>r.reduce((s,v,j)=>s+v*b[j][i],0))); }
  function invert(matrix) {
    const size = matrix.length;
    let I = matrix.map((r,i)=>r.map((_,j)=>i===j?1:0));
    let C = matrix.map(r=>r.slice());
    for (let i=0;i<size;i++){
      let e=C[i][i];
      if(e===0){for(let ii=i+1;ii<size;ii++){if(C[ii][i]!==0){[C[i],C[ii]]=[C[ii],C[i]];[I[i],I[ii]]=[I[ii],I[i]];break;}}e=C[i][i];if(e===0)return null;}
      for(let j=0;j<size;j++){C[i][j]/=e;I[i][j]/=e;}
      for(let ii=0;ii<size;ii++){if(ii===i)continue;let f=C[ii][i];for(let j=0;j<size;j++){C[ii][j]-=f*C[i][j];I[ii][j]-=f*I[i][j];}}
    }
    return I;
  }

  const XT = transpose(X);
  const XTX = multiply(XT,X);
  const XTY = multiply(XT,Y);
  const XTX_inv = invert(XTX);
  const A = multiply(XTX_inv,XTY).map(r=>r[0]);

  const model = x => A.reduce((sum,c,i)=>sum+c*(x**i),0);

  drawCanvas(model,false);
  document.getElementById("mse").textContent = calculateMSE(model);
  document.getElementById("equation").textContent = "y = " + A.map((c,i)=>`${c.toFixed(2)}x^${i}`).join(" + ");
}

// Clear canvas
function clearCanvas() {
  points = [];
  drawCanvas();
  document.getElementById("mse").textContent = "N/A";
  document.getElementById("equation").textContent = "N/A";
}
