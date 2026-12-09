(() => {
  const width = 480;
  const height = 280;
  const duration = 3600;
  const ink = '#3e2a21';
  const neutral = '#a38a75';
  const paper = '#fff5e4';
  const rust = '#893c2a';
  const amber = '#d19b50';
  const olive = '#5a663a';
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // A packing coloring of C8. Repeated colors 1, 2 and 3 are at distances 2, 4 and 4.
  const cycle = {
    points: [[240, 46], [340, 71], [386, 140], [340, 209], [240, 234], [140, 209], [94, 140], [140, 71]],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0]],
    colors: [1, 2, 1, 3, 1, 2, 1, 3]
  };
  const search = {
    points: [[78, 140], [179, 83], [179, 197], [285, 49], [285, 140], [285, 231], [400, 140]],
    edges: [[0, 1], [0, 2], [1, 3], [1, 4], [2, 4], [2, 5], [3, 6], [4, 6], [5, 6]],
    parents: [null, 0, 0, 1, 1, 2, 3]
  };
  const network = {
    points: [[64, 144], [157, 66], [160, 214], [253, 142], [304, 58], [305, 222], [411, 144]],
    edges: [
      [0, 1, 3], [0, 2, 7], [1, 3, 2], [1, 4, 6], [2, 3, 2], [2, 5, 2],
      [3, 4, 3], [3, 5, 3], [3, 6, 4], [4, 6, 3], [5, 6, 5]
    ],
    route: [[0, 1], [1, 3], [3, 6]]
  };

  function step(progress, start, end) {
    const t = Math.max(0, Math.min((progress - start) / (end - start), 1));
    return t * t * (3 - 2 * t);
  }

  function along([x1, y1], [x2, y2], progress) {
    return [x1 + (x2 - x1) * progress, y1 + (y2 - y1) * progress];
  }

  function edge(context, start, end, color, lineWidth, progress = 1) {
    if (progress <= 0) return;
    const [x, y] = along(start, end, progress);
    context.beginPath();
    context.moveTo(...start);
    context.lineTo(x, y);
    context.lineCap = 'round';
    context.lineWidth = lineWidth;
    context.strokeStyle = color;
    context.stroke();
  }

  function dot(context, [x, y], radius, fill) {
    context.beginPath();
    context.arc(x, y, radius, 0, 2 * Math.PI);
    context.fillStyle = fill;
    context.fill();
  }

  function text(context, label, [x, y], color, size = 16) {
    context.font = '600 ' + size + 'px system-ui, sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = color;
    context.fillText(label, x, y);
  }

  function node(context, point, radius, fill, stroke, label, labelColor = ink) {
    dot(context, point, radius + 1.25, stroke);
    dot(context, point, radius, fill);
    if (label) text(context, label, point, labelColor);
  }

  function baseEdges(context, graph) {
    for (const [from, to] of graph.edges) {
      edge(context, graph.points[from], graph.points[to], neutral, 2.1);
    }
  }

  function drawPacking(context, progress) {
    const fills = [rust, amber, olive];
    baseEdges(context, cycle);
    cycle.points.forEach((point, index) => {
      const color = cycle.colors[index];
      const fill = fills[color - 1];
      const reveal = step(progress, 0.07 + index * 0.08, 0.25 + index * 0.08);
      node(context, point, 17, paper, neutral);
      context.save();
      context.globalAlpha = reveal;
      node(context, point, 17, fill, fill, String(color), color === 2 ? ink : paper);
      context.restore();
    });
  }

  function drawTraversal(context, progress) {
    baseEdges(context, search);
    search.points.forEach((point, index) => {
      if (index === 0) return;
      const reveal = step(progress, 0.09 + index * 0.105, 0.23 + index * 0.105);
      edge(context, search.points[search.parents[index]], point, rust, 4.4, reveal);
    });

    search.points.forEach((point, index) => {
      const reveal = step(progress, 0.12 + index * 0.105, 0.26 + index * 0.105);
      node(context, point, 16, paper, neutral);
      context.save();
      context.globalAlpha = reveal;
      const fill = index === 0 ? rust : amber;
      node(context, point, 16, fill, rust, String(index + 1), index === 0 ? paper : ink);
      context.restore();
    });
  }

  function drawRoute(context, progress) {
    baseEdges(context, network);
    let signal;
    const activeNodes = new Set([0]);
    network.route.forEach(([from, to], index) => {
      const reveal = step(progress, 0.1 + index * 0.23, 0.4 + index * 0.23);
      const start = network.points[from];
      const end = network.points[to];
      edge(context, start, end, olive, 5, reveal);
      if (reveal > 0 && reveal < 1) signal = along(start, end, reveal);
      if (reveal >= 1) activeNodes.add(to);
    });

    for (const [from, to, cost] of network.edges) {
      const middle = along(network.points[from], network.points[to], 0.5);
      dot(context, middle, 10.5, paper);
      text(context, String(cost), middle, ink, 13);
    }
    if (signal) dot(context, signal, 5.6, amber);

    network.points.forEach((point, index) => {
      const terminal = index === 0 || index === network.points.length - 1;
      const active = activeNodes.has(index);
      const label = index === 0 ? 's' : 't';
      const color = active ? olive : neutral;
      node(context, point, terminal ? 15 : 10, active ? olive : paper, color, terminal ? label : '', active ? paper : ink);
    });
  }

  const diagrams = {
    structure: drawPacking,
    algorithm: drawTraversal,
    network: drawRoute
  };

  for (const canvas of document.querySelectorAll('canvas[data-graph-motion]')) {
    const draw = diagrams[canvas.dataset.graphMotion];
    const context = canvas.getContext('2d');
    if (!draw || !context) continue;
    const replay = canvas.closest('figure')?.querySelector('[data-graph-replay]');
    let progress = motion.matches ? 1 : 0;
    let frame = 0;
    let observer;

    function paint() {
      context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      context.clearRect(0, 0, width, height);
      draw(context, progress);
    }

    function resize() {
      const bounds = canvas.getBoundingClientRect();
      if (bounds.width <= 0 || bounds.height <= 0) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 3);
      const pixelWidth = Math.max(1, Math.round(bounds.width * ratio));
      const pixelHeight = Math.max(1, Math.round(bounds.height * ratio));
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
      paint();
    }

    function play() {
      if (motion.matches) return;
      observer?.disconnect();
      cancelAnimationFrame(frame);
      let started;
      progress = 0;
      paint();
      function tick(time) {
        started ??= time;
        progress = Math.min((time - started) / duration, 1);
        paint();
        if (progress < 1) frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }

    if (replay) {
      replay.hidden = motion.matches;
      replay.addEventListener('click', play);
    }
    motion.addEventListener('change', () => {
      if (replay) replay.hidden = motion.matches;
      if (!motion.matches) return;
      observer?.disconnect();
      cancelAnimationFrame(frame);
      progress = 1;
      paint();
    });

    resize();
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
    window.addEventListener('resize', resize);

    if (motion.matches) continue;
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.intersectionRatio >= 0.2)) play();
      }, { threshold: 0.2 });
      observer.observe(canvas);
    } else {
      play();
    }
  }
})();
