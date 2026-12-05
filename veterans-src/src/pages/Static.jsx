import { hooks } from "../lib/ui.jsx";
/* Sources and Privacy: content only. */
export default function Static({ Content }) {
  return <Content {...hooks({}, {})} />;
}
