import clsx from 'clsx'

export default function YouTube({
    id,
    start,
    className,
}: {
    id: string
    start?: number
    className?: string
}) {
    const src = start !== undefined
        ? `https://www.youtube.com/embed/${id}?start=${start}`
        : `https://www.youtube.com/embed/${id}`

    return (
        <div
            className={clsx(
                'my-8',
                'overflow-hidden rounded-2xl',
                className
            )}
        >
            <iframe
                className="aspect-video w-full"
                src={src}
                title="YouTube Video Player"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
            />
        </div>
    )
}
