// For loops that look for the nearest of many triangles to a point: true if this one can't be nearer than the best so far (a squared distance). Asking the triangle itself (closestPointToPoint) costs many times more; with this first, the result is the same.
export function tooFar(tri, p, best) {
  const b = tri.ball ||= ballOf(tri), x = p.x - b.x, y = p.y - b.y, z = p.z - b.z, reach = b.r + Math.sqrt(best); return x * x + y * y + z * z > reach * reach;
}
function ballOf({a, b, c}) {
  const x = (a.x + b.x + c.x) / 3, y = (a.y + b.y + c.y) / 3, z = (a.z + b.z + c.z) / 3; return {x, y, z, r: 1e-6 + Math.max(...[a, b, c].map(q => Math.hypot(q.x - x, q.y - y, q.z - z)))};
}
