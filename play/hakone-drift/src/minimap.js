/**
 * Renders the circular rotating motorsport radar minimap in the bottom-left HUD.
 */
export function createMinimap(canvas, track) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const cx = W / 2;
  const cy = H / 2;
  const SCALE = 0.255; // World meters to minimap pixels

  function render(player, racers) {
    ctx.clearRect(0, 0, W, H);

    // Clip to circular shell
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, cx - 2, 0, Math.PI * 2);
    ctx.clip();

    // Dark translucent radar background
    ctx.fillStyle = 'rgba(13, 17, 28, 0.88)';
    ctx.fillRect(0, 0, W, H);

    // Subtle radar grid rings
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.arc(cx, cy, 62, 0, Math.PI * 2);
    ctx.stroke();

    // Rotate & translate around player heading so player always points UP!
    const px = player.pos.x;
    const pz = player.pos.z;
    // Car forward is (sin(h), cos(h)); map it to screen UP (0, -1)
    const cosH = Math.cos(player.heading);
    const sinH = Math.sin(player.heading);

    const toMini = (wx, wz) => {
      const dx = wx - px;
      const dz = wz - pz;
      // Forward component = dx*sinH + dz*cosH -> maps to -y
      // Right component = -dx*cosH + dz*sinH -> maps to +x
      const fwd = dx * sinH + dz * cosH;
      const right = -dx * cosH + dz * sinH;
      return {
        x: cx + right * SCALE,
        y: cy - fwd * SCALE
      };
    };

    // Draw closed track ribbon outline + red centerline
    ctx.beginPath();
    const samples = track.samples;
    for (let i = 0; i < samples.length; i += 2) {
      const p = toMini(samples[i].pos.x, samples[i].pos.z);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 8.5;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.strokeStyle = '#e54230';
    ctx.lineWidth = 4.5;
    ctx.stroke();

    // Draw start/finish marker tick
    const sp0 = toMini(samples[0].pos.x, samples[0].pos.z);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sp0.x - 4, sp0.y - 4, 8, 8);

    // Draw rival cars as colored glowing dots
    for (const r of racers) {
      if (r.isPlayer) continue;
      const rp = toMini(r.pos.x, r.pos.z);
      ctx.fillStyle = '#' + r.carObj.preset.color.toString(16).padStart(6, '0');
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Draw player chevron arrow centered in radar
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 10);
    ctx.lineTo(cx + 6.5, cy + 7);
    ctx.lineTo(cx, cy + 3);
    ctx.lineTo(cx - 6.5, cy + 7);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  return { render };
}
