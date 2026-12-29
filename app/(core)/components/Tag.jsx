// A quiet label. Colour is reserved for physics and for actions, so a topic is
// told apart by its name (`tag.color` is still used by older data, not here).
export default function Tag({ tag, className = "" }) {
  return <span className={`tag ${className}`.trim()}>{tag.name}</span>;
}
