import Toast from "@/components/Toast";

// Says that something went wrong.
export default function ErrorToast({ message, onDismiss }) {
  return (
    <Toast
      message={message}
      onDismiss={onDismiss}
      role="alert"
      className="border-red-500/30 text-red-400"
    />
  );
}
