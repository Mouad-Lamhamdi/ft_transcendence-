export interface CarReview {
  id: string
  rating: number
  comment: string
  reviewerName: string
  createdAt: string
}

export interface CarReviewSummary {
  averageRating: number
  reviewCount: number
}
