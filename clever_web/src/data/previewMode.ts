export const PREVIEW_TOPIC: number | null = import.meta.env.DEV ? 6 : null

export const isPreviewTopic = (topicNumber: number) => PREVIEW_TOPIC !== null && topicNumber === PREVIEW_TOPIC
