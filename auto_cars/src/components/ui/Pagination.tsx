import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from './Button'

interface PaginationProps {
  currentPage: number
  pageCount: number
  onPageChange: (page: number) => void
}

export function Pagination({
  currentPage,
  pageCount,
  onPageChange,
}: PaginationProps) {
  if (pageCount <= 0) return null

  return (
    <nav
      aria-label="Car catalog pages"
      className="mt-8 flex items-center justify-center gap-2"
    >
      <Button
        aria-label="Previous page"
        disabled={currentPage === 1}
        onClick={() => onPageChange(currentPage - 1)}
        className="px-3 py-2"
      >
        <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        <span>Previous</span>
      </Button>
      {Array.from({ length: pageCount }, (_, index) => {
        const page = index + 1
        const isCurrent = page === currentPage

        return (
          <Button
            key={page}
            aria-current={isCurrent ? 'page' : undefined}
            aria-label={`Page ${page}`}
            variant={isCurrent ? 'primary' : 'secondary'}
            onClick={() => onPageChange(page)}
            className="h-10 min-w-10 px-3"
          >
            {page}
          </Button>
        )
      })}
      <Button
        aria-label="Next page"
        disabled={currentPage === pageCount}
        onClick={() => onPageChange(currentPage + 1)}
        className="px-3 py-2"
      >
        <span>Next</span>
        <ChevronRight aria-hidden="true" className="h-4 w-4" />
      </Button>
    </nav>
  )
}
