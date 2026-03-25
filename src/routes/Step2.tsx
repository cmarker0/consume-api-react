import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { authorizedFetch } from "~/auth/authorizedFetch";

type Comment = {
  id: number;
  content: string | null;
  author: { name: string | null };
  createdAt: string;
};

type Post = {
  id: number;
  title: string;
  content: string | null;
  author: { name: string | null };
  createdAt: string;
  comments: Comment[] | null;
};

const usePosts = () => {
  return useQuery({
    queryKey: ["posts"],
    queryFn: (): Promise<Post[]> =>
      authorizedFetch("http://localhost:5000/api/v1/Posts", {
        method: "GET",
      }).then((res) => res.json()),
  });
}

const useCreatePost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { title: string; content: string }) =>
      authorizedFetch("http://localhost:5000/api/v1/Posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then((res) => res.json()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["posts"] }),
  });
}

const useCreateComment = (postId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (content: string) =>
      authorizedFetch(`http://localhost:5000/api/v1/Posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      }).then((res) => res.json()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["posts"] }),
  });
}

const CommentItem = ({ comment }: { comment: Comment }) => {
  return (
    <div style={{ marginBottom: "0.5rem" }}>
      <p className="bf-p" style={{ margin: 0 }}>{comment.content}</p>
      <p className="bf-p" style={{ color: "#666", fontSize: "0.75rem", margin: 0 }}>
        {comment.author.name} - {new Date(comment.createdAt).toLocaleDateString()}
      </p>
    </div>
  );
}

const PostCard = ({ post }: { post: Post }) => {
  const [commentText, setCommentText] = useState("");
  const createComment = useCreateComment(post.id);

  const handleAddComment = () => {
    if (!commentText.trim()) return;
    createComment.mutate(commentText, {
      onSuccess: () => setCommentText(""),
    });
  }

  return (
    <div
      style={{
        border: "1px solid #ccc",
        borderRadius: 8,
        padding: "1rem",
        marginBottom: "1rem",
      }}
    >
      <h2 className="bf-h2">{post.title}</h2>
      {post.content && <p className="bf-p">{post.content}</p>}
      <p className="bf-p" style={{ color: "#666", fontSize: "0.875rem" }}>
        By {post.author.name} - {new Date(post.createdAt).toLocaleDateString()}
      </p>

      {post.comments && post.comments.length > 0 && (
        <div style={{ marginTop: "0.75rem", paddingLeft: "1rem", borderLeft: "3px solid #eee" }}>
          <p className="bf-p" style={{ fontWeight: 600, marginBottom: "0.5rem" }}>
            Comments ({post.comments.length})
          </p>
          {post.comments.map((comment) => (
            <CommentItem key={comment.id} comment={comment} />
          ))}
        </div>
      )}

      <div style={{ marginTop: "0.75rem", display: "flex", gap: "0.5rem" }}>
        <input
          style={{ flex: 1, padding: "0.375rem 0.5rem", border: "1px solid #ccc", borderRadius: 4 }}
          placeholder="Write a comment..."
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAddComment()}
        />
        <button type="button" onClick={handleAddComment}>
          Add comment
        </button>
      </div>
    </div>
  );
}

const NewPostForm = () => {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const createPost = useCreatePost();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    createPost.mutate({ title, content }, {
      onSuccess: () => {
        setTitle("");
        setContent("");
      },
    });
  }

  return (
    <form onSubmit={handleSubmit} style={{ border: "1px solid #ccc", borderRadius: 8, padding: "1rem", marginBottom: "1rem" }}>
      <h2 className="bf-h2">New post</h2>
      <div style={{ marginBottom: "0.5rem" }}>
        <label className="bf-label">
          Title
          <input
            style={{ display: "block", width: "100%", padding: "0.375rem 0.5rem", border: "1px solid #ccc", borderRadius: 4, marginTop: 4 }}
            placeholder="Post title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
      </div>
      <div style={{ marginBottom: "0.75rem" }}>
        <label className="bf-label">
          Content
          <textarea
            style={{ display: "block", width: "100%", padding: "0.375rem 0.5rem", border: "1px solid #ccc", borderRadius: 4, marginTop: 4 }}
            placeholder="Post content (optional)"
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </label>
      </div>
      <button type="submit">Create post</button>
    </form>
  );
}

export default function Step2() {
  const postsQuery = usePosts();

  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: "2rem" }}>
      <h1 className="bf-h1">Posts</h1>

      <NewPostForm />

      {postsQuery.isPending && <p className="bf-p">Loading...</p>}
      {postsQuery.isError && (
        <p className="bf-p">Error: {postsQuery.error.message}</p>
      )}

      {postsQuery.data?.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
    </div>
  );
}
