"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BASE_BACKEND_URL } from "@/lib/constants";
import { useUser } from "@clerk/nextjs";
import {
  BarChart3,
  Building2,
  ExternalLink,
  MessageSquare,
  Plus,
  Reply,
  Star,
} from "lucide-react";
import { useEffect, useState } from "react";

interface GMBPost {
  id: string;
  postType: string;
  title?: string;
  summary: string;
  status: string;
  publishedAt?: string;
  mediaUrls: string[];
}

interface GMBReview {
  id: string;
  reviewerName: string;
  rating: number;
  comment?: string;
  reviewDate: string;
  response?: string;
  isResponded: boolean;
}

interface GMBInsights {
  views: number;
  clicks: number;
  calls: number;
  directionRequests: number;
}

export function GMBDashboard() {
  const { user } = useUser();
  const [posts, setPosts] = useState<GMBPost[]>([]);
  const [reviews, setReviews] = useState<GMBReview[]>([]);
  const [insights, setInsights] = useState<GMBInsights | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      fetchGMBData();
    }
  }, [user?.id]);

  const fetchGMBData = async () => {
    try {
      setIsLoading(true);

      // Fetch posts and reviews in parallel
      const [postsRes, reviewsRes] = await Promise.all([
        fetch(`${BASE_BACKEND_URL}/api/v1/google-my-business/posts/db`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: user?.id }),
        }),
        fetch(`${BASE_BACKEND_URL}/api/v1/google-my-business/reviews/db`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: user?.id }),
        }),
      ]);

      if (postsRes.ok) {
        const postsData = await postsRes.json();
        if (postsData.success) {
          setPosts(postsData.data || []);
        } else {
          console.error("Failed to fetch posts:", postsData.message);
        }
      } else {
        console.error("Posts API request failed:", postsRes.status);
      }

      if (reviewsRes.ok) {
        const reviewsData = await reviewsRes.json();
        if (reviewsData.success) {
          setReviews(reviewsData.data || []);
        } else {
          console.error("Failed to fetch reviews:", reviewsData.message);
        }
      } else {
        console.error("Reviews API request failed:", reviewsRes.status);
      }

      // Mock insights data for now (will be replaced with real API call later)
      setInsights({
        views: 1250,
        clicks: 89,
        calls: 23,
        directionRequests: 45,
      });
    } catch (error) {
      console.error("Error fetching GMB data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${
          i < rating ? "text-yellow-400 fill-current" : "text-gray-300"
        }`}
      />
    ));
  };

  const handleRespondToReview = async (reviewId: string, response: string) => {
    try {
      const responseRes = await fetch(
        `${BASE_BACKEND_URL}/api/v1/google-my-business/reviews/respond`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: user?.id,
            reviewId,
            response,
          }),
        }
      );

      if (responseRes.ok) {
        const responseData = await responseRes.json();
        if (responseData.success) {
          // Refresh reviews data
          fetchGMBData();
        } else {
          console.error("Failed to respond to review:", responseData.message);
        }
      } else {
        console.error(
          "Review response API request failed:",
          responseRes.status
        );
      }
    } catch (error) {
      console.error("Error responding to review:", error);
    }
  };

  const handleCreatePost = async () => {
    try {
      // For now, show a simple prompt. In a real app, you'd have a proper form/modal
      const title = prompt("Enter post title:");
      const summary = prompt("Enter post content:");
      const postType =
        prompt("Enter post type (UPDATE, EVENT, OFFER, PRODUCT):") || "UPDATE";

      if (title && summary) {
        const postRes = await fetch(
          `${BASE_BACKEND_URL}/api/v1/google-my-business/posts/create`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              userId: user?.id,
              locationId: "default", // You'll need to get the actual location ID
              postType,
              title,
              summary,
            }),
          }
        );

        if (postRes.ok) {
          const postData = await postRes.json();
          if (postData.success) {
            // Refresh posts data
            fetchGMBData();
          } else {
            console.error("Failed to create post:", postData.message);
          }
        } else {
          console.error("Create post API request failed:", postRes.status);
        }
      }
    } catch (error) {
      console.error("Error creating post:", error);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Google My Business</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-1/2"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Google My Business</h2>
        <Button onClick={handleCreatePost}>
          <Plus className="h-4 w-4 mr-2" />
          Create Post
        </Button>
      </div>

      {/* Insights Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Profile Views
                </p>
                <p className="text-2xl font-bold">
                  {insights?.views.toLocaleString()}
                </p>
              </div>
              <BarChart3 className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Website Clicks
                </p>
                <p className="text-2xl font-bold">{insights?.clicks}</p>
              </div>
              <ExternalLink className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Phone Calls</p>
                <p className="text-2xl font-bold">{insights?.calls}</p>
              </div>
              <MessageSquare className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Directions</p>
                <p className="text-2xl font-bold">
                  {insights?.directionRequests}
                </p>
              </div>
              <Building2 className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs for Posts and Reviews */}
      <Tabs defaultValue="posts" className="space-y-4">
        <TabsList>
          <TabsTrigger value="posts">Posts ({posts.length})</TabsTrigger>
          <TabsTrigger value="reviews">Reviews ({reviews.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="posts" className="space-y-4">
          {posts.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center">
                <Building2 className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold mb-2">No posts yet</h3>
                <p className="text-gray-600 mb-4">
                  Create your first Google My Business post to engage with
                  customers
                </p>
                <Button onClick={handleCreatePost}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Post
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {posts.map((post) => (
                <Card key={post.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">
                        {post.title || "Untitled Post"}
                      </CardTitle>
                      <Badge
                        variant={
                          post.status === "PUBLISHED" ? "default" : "secondary"
                        }
                      >
                        {post.status}
                      </Badge>
                    </div>
                    <CardDescription>
                      {post.postType} •{" "}
                      {post.publishedAt &&
                        new Date(post.publishedAt).toLocaleDateString()}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600 mb-4">{post.summary}</p>
                    {post.mediaUrls.length > 0 && (
                      <div className="flex gap-2">
                        {post.mediaUrls.slice(0, 3).map((url, index) => (
                          <img
                            key={index}
                            src={url}
                            alt={`Post media ${index + 1}`}
                            className="w-16 h-16 object-cover rounded"
                          />
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="reviews" className="space-y-4">
          {reviews.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center">
                <MessageSquare className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold mb-2">No reviews yet</h3>
                <p className="text-gray-600">
                  Customer reviews will appear here once they start coming in
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {reviews.map((review) => (
                <Card key={review.id}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium">
                            {review.reviewerName.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium">{review.reviewerName}</p>
                          <div className="flex items-center gap-1">
                            {renderStars(review.rating)}
                            <span className="text-sm text-gray-500 ml-2">
                              {new Date(review.reviewDate).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                      {!review.isResponded && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const response = prompt(
                              "Enter your response to this review:"
                            );
                            if (response && response.trim()) {
                              handleRespondToReview(review.id, response.trim());
                            }
                          }}
                        >
                          <Reply className="h-4 w-4 mr-2" />
                          Respond
                        </Button>
                      )}
                    </div>

                    {review.comment && (
                      <p className="text-gray-700 mb-4">{review.comment}</p>
                    )}

                    {review.response && (
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <p className="text-sm font-medium text-gray-600 mb-1">
                          Your response:
                        </p>
                        <p className="text-gray-700">{review.response}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
