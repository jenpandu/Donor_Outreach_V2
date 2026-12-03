import { useReviewQueue } from "../api/hooks";
import type { Message } from "../api/types";
import MessageTags from "./MessageTags";

interface ReviewQueueProps {
  campaignId: number;
  selectedMessageId: number | null;
  onSelect: (messageId: number) => void;
}

function ReviewQueue({ campaignId, selectedMessageId, onSelect }: ReviewQueueProps) {
  const { data, isLoading, error, refetch } = useReviewQueue(campaignId);

  if (isLoading) return <p role="status">Loading messages…</p>;

  if (error) {
    return (
      <div className="notice" role="alert">
        <p>Couldn't load the review queue: {error.message}</p>
        <button type="button" onClick={() => refetch()}>
          Try again
        </button>
      </div>
    );
  }

  const messages = data?.items ?? [];

  return (
    <section aria-labelledby="queue-heading">
      <h2 id="queue-heading">Review queue ({messages.length})</h2>
      {messages.length === 0 ? (
        <p className="notice">No messages are waiting for review.</p>
      ) : (
        <ul className="queue">
          {messages.map((message) => (
            <QueueItem
              key={message.id}
              message={message}
              isSelected={message.id === selectedMessageId}
              onSelect={() => onSelect(message.id)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

interface QueueItemProps {
  message: Message;
  isSelected: boolean;
  onSelect: () => void;
}

function QueueItem({ message, isSelected, onSelect }: QueueItemProps) {
  const isForeign = message.original_language !== message.target_language;

  return (
    <li className={isSelected ? "queue-item selected" : "queue-item"}>
      <div className="queue-item-header">
        {/* The button is the donor name; CSS stretches its click area over the whole card.
            Keeping the label short means screen readers don't read the full message as the button name. */}
        <button
          type="button"
          className="queue-item-button"
          aria-pressed={isSelected}
          onClick={onSelect}
        >
          {message.donor_name}
        </button>
        <time dateTime={message.created_at}>{new Date(message.created_at).toLocaleString()}</time>
      </div>

      <p>{message.translated_text ?? message.original_text}</p>

      {isForeign && message.translated_text !== null && (
        <p className="original" lang={message.original_language}>
          {message.original_text}
        </p>
      )}

      <MessageTags message={message} />
    </li>
  );
}

export default ReviewQueue;
