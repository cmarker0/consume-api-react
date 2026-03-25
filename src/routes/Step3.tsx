import { faTrashCan } from "@fortawesome/free-regular-svg-icons/faTrashCan";
import { faUser } from "@fortawesome/free-regular-svg-icons/faUser";
import { faPlus } from "@fortawesome/free-solid-svg-icons";
import Button from "@intility/bifrost-react/Button";
import Grid from "@intility/bifrost-react/Grid";
import useDateTimeFormatter from "@intility/bifrost-react/hooks/useDateTimeFormatter";
import Icon from "@intility/bifrost-react/Icon";
import Inline from "@intility/bifrost-react/Inline";
import Input from "@intility/bifrost-react/Input";
import Section from "@intility/bifrost-react/Section";
import TextArea from "@intility/bifrost-react/TextArea";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { authorizedFetch } from "~/auth/authorizedFetch";
import { msalInstance } from "~/auth/instance";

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
  authorId: string | null;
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
};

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
};

const useDeletePost = (postId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      authorizedFetch(`http://localhost:5000/api/v1/Posts/${postId}`, {
        method: "DELETE",
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["posts"] }),
  });
};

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
};

const ProfilePicture = () => {
  return (
    <div
      style={{
        width: 32,
        height: 32,
        borderRadius: "50%",
        background: "var(--bfc-theme)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "var(--bfc-theme-c)",
        flexShrink: 0,
      }}
    >
      <Icon icon={faUser} />
    </div>
  );
};

const CommentItem = ({ comment }: { comment: Comment }) => {
  const formatDate = useDateTimeFormatter();

  return (
    <div style={{ marginBottom: "var(--bfs8)" }}>
      <Inline align="center" gap={8}>
        <ProfilePicture />
        <div>
          <p className="bf-p" style={{ margin: 0, fontWeight: 600 }}>
            {comment.author.name}
          </p>
          <p
            className="bf-p"
            style={{
              margin: 0,
              color: "var(--bfc-base-c-2)",
              fontSize: "0.75rem",
            }}
          >
            {formatDate({ date: comment.createdAt })}
          </p>
        </div>
      </Inline>
      <p className="bf-p" style={{ margin: "var(--bfs8) 0 0" }}>
        {comment.content}
      </p>
    </div>
  );
};

const AddCommentForm = ({ postId }: { postId: number }) => {
  const [commentText, setCommentText] = useState("");
  const createComment = useCreateComment(postId);

  const handleAddComment = () => {
    if (!commentText.trim()) return;
    createComment.mutate(commentText, {
      onSuccess: () => setCommentText(""),
    });
  };

  return (
    <Inline align="bottom">
      <Inline.Stretch>
        <Input
          label="Comment"
          hideLabel
          placeholder="Write a comment..."
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAddComment()}
        />
      </Inline.Stretch>
      <Button
        onClick={handleAddComment}
        state={createComment.isPending ? "inactive" : "default"}
      >
        {createComment.isPending ? <Icon.Spinner marginRight /> : null}
        Add comment
      </Button>
    </Inline>
  );
};

const PostCard = ({ post }: { post: Post }) => {
  const formatDate = useDateTimeFormatter();
  const deletePost = useDeletePost(post.id);
  const currentUserId = msalInstance.getActiveAccount()?.localAccountId;
  const isAuthor = currentUserId === post.authorId;

  return (
    <Section>
      <Section.Header>
        <Inline align="center">
          <Inline.Stretch>{post.title}</Inline.Stretch>
          <Button
            small
            variant="flat"
            state={deletePost.isPending || !isAuthor ? "inactive" : "alert"}
            onClick={() => deletePost.mutate()}
            aria-label="Delete post"
          >
            <Icon icon={faTrashCan} />
          </Button>
        </Inline>
      </Section.Header>
      <Section.Content>
        {post.content && <p className="bf-p">{post.content}</p>}
        <p
          className="bf-p"
          style={{ color: "var(--bfc-base-c-2)", fontSize: "0.875rem" }}
        >
          By {post.author.name} - {formatDate({ date: post.createdAt })}
        </p>
      </Section.Content>

      <Section.Content
        borderTop
        style={{ borderLeft: "3px solid var(--bfc-theme)" }}
      >
        {post.comments && post.comments.length > 0 ? (
          <>
            <p
              className="bf-p"
              style={{ fontWeight: 600, marginBottom: "var(--bfs8)" }}
            >
              Comments ({post.comments.length})
            </p>
            {post.comments.map((comment) => (
              <CommentItem key={comment.id} comment={comment} />
            ))}
          </>
        ) : (
          <p
            className="bf-p"
            style={{ color: "var(--bfc-base-c-2)", margin: 0 }}
          >
            No comments yet.
          </p>
        )}
      </Section.Content>

      <Section.Content borderTop>
        <AddCommentForm postId={post.id} />
      </Section.Content>
    </Section>
  );
};

const NewPostForm = () => {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const createPost = useCreatePost();

  const handleSubmit = () => {
    if (!title.trim()) return;
    createPost.mutate(
      { title, content },
      {
        onSuccess: () => {
          setTitle("");
          setContent("");
        },
      },
    );
  };

  return (
    <Section>
      <Section.Header>
        <Icon icon={faPlus} marginRight />
        New post
      </Section.Header>
      <Section.Content>
        <Grid gap={12}>
          <Input
            label="Title"
            placeholder="Post title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <TextArea
            label="Content"
            placeholder="Post content (optional)"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            optional
          />
          <Inline>
            <Inline.Separator />
            <Button
              variant="filled"
              onClick={handleSubmit}
              state={createPost.isPending ? "inactive" : "default"}
            >
              {createPost.isPending ? <Icon.Spinner marginRight /> : null}
              Create post
            </Button>
          </Inline>
        </Grid>
      </Section.Content>
    </Section>
  );
};

export default function Step3() {
  const postsQuery = usePosts();

  return (
    <Grid
      gap={32}
      style={{ maxWidth: 1280, margin: "0 auto", padding: "2rem" }}
    >
      <h1 className="bf-h1">Posts</h1>

      <NewPostForm />

      {postsQuery.isPending && (
        <p className="bf-p">
          <Icon.Spinner marginRight />
          Loading posts...
        </p>
      )}

      {postsQuery.isError && (
        <p className="bf-p" style={{ color: "var(--bfc-base-c-alert)" }}>
          Error: {postsQuery.error.message}
        </p>
      )}

      {postsQuery.data && (
        <Grid gap={16}>
          {postsQuery.data.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </Grid>
      )}
    </Grid>
  );
}
