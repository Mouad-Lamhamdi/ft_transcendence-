import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from './Button'

interface PaginationProps {
  currentPage: number
  pageCount: number
  onPageChange: (page: number) => void
}

// First page, last page, and the pages next to the current one. 0 means "…".
function getVisiblePages(currentPage: number, pageCount: number): number[] {
  const pages: number[] = []
  for (let page = 1; page <= pageCount; page++) {
    if (page === 1 || page === pageCount || Math.abs(page - currentPage) <= 1) {
      pages.push(page)
    } else if (pages[pages.length - 1] !== 0) {
      pages.push(0)
    }
  }
  return pages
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
      className="mt-8 flex flex-wrap items-center justify-center gap-2"
    >
      <Button
        aria-label="Previous page"
        disabled={currentPage === 1}
        onClick={() => onPageChange(currentPage - 1)}
        className="px-3 py-2"
      >
        <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        <span className="hidden sm:inline">Previous</span>
      </Button>
      {getVisiblePages(currentPage, pageCount).map((page, index) => {
        if (page === 0) {
          return (
            <span key={`gap-${index}`} className="px-1 text-slate-500">
              …
            </span>
          )
        }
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
        <span className="hidden sm:inline">Next</span>
        <ChevronRight aria-hidden="true" className="h-4 w-4" />
      </Button>
    </nav>
  )
}
