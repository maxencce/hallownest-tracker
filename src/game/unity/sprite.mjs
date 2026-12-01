// Reconstitue un sprite : zone de l'atlas, orientation, puis découpe selon le maillage.
import { flipX, flipY, maskTriangles, rotate90 } from '../image.mjs';

const TIGHT = 0;
const FLOAT32 = 0, POSITION = 0;
const FORMAT_BYTES = [4, 2, 1, 1, 2, 2, 1, 1, 2, 2, 4, 4];

const ORIENT = { 0: i => i, 1: flipX, 2: flipY, 3: i => flipX(flipY(i)), 4: rotate90 };
const settings = raw => ({ packed: raw & 1, mode: (raw >> 1) & 1, rotation: (raw >> 2) & 15 });

const sameKey = (a, b) => a.second === b.second && Object.values(a.first).every((v, i) => v === Object.values(b.first)[i]);

function positions({ m_VertexCount: count, m_Channels: channels, m_DataSize: data }) {
  const channel = channels[POSITION];
  if (channel.format !== FLOAT32 || (channel.dimension & 15) < 2 || channel.stream !== 0) throw new Error('maillage non pris en charge');
  const stride = channels.filter(c => c.stream === 0).reduce((sum, c) => sum + FORMAT_BYTES[c.format] * (c.dimension & 15), 0);
  return Array.from({ length: count }, (_v, i) => {
    const at = i * stride + channel.offset;
    return [data.readFloatLE(at), data.readFloatLE(at + 4)];
  });
}

/** Triangles du maillage, en pixels depuis le coin bas gauche. */
function triangles(renderData, pixelsPerUnit) {
  const points = positions(renderData.m_VertexData);
  const minX = Math.min(...points.map(p => p[0])), minY = Math.min(...points.map(p => p[1]));
  const scaled = points.map(([x, y]) => [(x - minX) * pixelsPerUnit, (y - minY) * pixelsPerUnit]);
  const result = [];
  for (const { firstByte, indexCount, baseVertex } of renderData.m_SubMeshes) {
    for (let i = 0; i + 2 < indexCount; i += 3) {
      result.push([0, 1, 2].map(k => scaled[baseVertex + renderData.m_IndexBuffer.readUInt16LE(firstByte + (i + k) * 2)]));
    }
  }
  return result;
}

/** source : { sprite(id), atlas(id), texture(id) } */
export function renderSprite(source, id) {
  const sprite = source.sprite(id);
  const atlasId = sprite.m_SpriteAtlas.m_PathID;
  const data = atlasId === 0n ? sprite.m_RD : source.atlas(atlasId).m_RenderDataMap.find(p => sameKey(p.first, sprite.m_RenderDataKey))?.second;
  if (!data) throw new Error(`sprite absent de son atlas : ${sprite.m_Name}`);

  const { x, y, width, height } = data.textureRect;
  const left = Math.round(x), bottom = Math.round(y);
  let image = source.texture(data.texture.m_PathID).region(left, bottom, Math.round(x + width) - left, Math.round(y + height) - bottom);
  const { packed, mode, rotation } = settings(data.settingsRaw);
  if (packed) {
    const orient = ORIENT[rotation];
    if (!orient) throw new Error(`orientation non prise en charge : ${rotation}`);
    image = orient(image);
  }
  if (mode === TIGHT) maskTriangles(image, triangles(sprite.m_RD, sprite.m_PixelsToUnits));
  return flipY(image); // première ligne en haut
}
