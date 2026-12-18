// Status ke hisab se rang wala chhota label
const colors = {
  Active: "green",
  "Due Soon": "orange",
  Overdue: "red",
  "Out of Service": "gray",
};

export default function StatusBadge({ status }) {
  return <span className={`badge badge-${colors[status] || "gray"}`}>{status}</span>;
}
