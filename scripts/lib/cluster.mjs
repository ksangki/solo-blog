// 8장: 비슷한 글끼리 묶기(평균 연결 병합).
// 처음에는 글 하나가 묶음 하나입니다. "두 묶음의 글끼리 잰 유사도의 평균"이 가장 높은 쌍을 합치는 일을,
// 그 평균이 기준(threshold)보다 낮아지거나 합치면 너무 커질 때까지 되풀이합니다.

export function cosine(a, b) {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB) || 1);
}

export function similarityMatrix(vectors) {
  return vectors.map((a) => vectors.map((b) => cosine(a, b)));
}

function averageBetween(sim, groupA, groupB) {
  let sum = 0;
  for (const i of groupA) for (const j of groupB) sum += sim[i][j];
  return sum / (groupA.length * groupB.length);
}

// 돌려주는 값: 글 번호(입력 순서)의 배열들. 예: [[0, 1, 6], [2, 5], [3], ...]
export function clusterAverage(sim, { threshold = 0.66, maxSize = 12 } = {}) {
  const clusters = sim.map((_, i) => [i]);
  while (true) {
    let best = null;
    for (let x = 0; x < clusters.length; x++) {
      for (let y = x + 1; y < clusters.length; y++) {
        if (clusters[x].length + clusters[y].length > maxSize) continue;
        const score = averageBetween(sim, clusters[x], clusters[y]);
        if (score >= threshold && (!best || score > best.score)) best = { x, y, score };
      }
    }
    if (!best) return clusters;
    clusters[best.x] = clusters[best.x].concat(clusters[best.y]);
    clusters.splice(best.y, 1);
  }
}

// 묶음 안에서 다른 글과 평균적으로 가장 비슷한 글. 이 글의 제목을 주제 이름으로 씁니다.
export function representative(sim, group) {
  let best = group[0];
  let bestScore = -Infinity;
  for (const i of group) {
    const others = group.filter((j) => j !== i);
    const score = others.length === 0 ? 0 : averageBetween(sim, [i], others);
    if (score > bestScore) {
      best = i;
      bestScore = score;
    }
  }
  return best;
}

// 묶음 안 글끼리의 평균 유사도. 1에 가까울수록 한 주제에 가깝습니다.
export function cohesion(sim, group) {
  if (group.length < 2) return 1;
  let sum = 0;
  let pairs = 0;
  for (let a = 0; a < group.length; a++) {
    for (let b = a + 1; b < group.length; b++) {
      sum += sim[group[a]][group[b]];
      pairs++;
    }
  }
  return sum / pairs;
}
