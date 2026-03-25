import { useQuery } from "@tanstack/react-query";
import { authorizedFetch } from "~/auth/authorizedFetch";
import styles from "./Step1.module.css";

type Post = {
  id: number;
  title: string;
  content: string | null;
  author: { name: string | null };
  createdAt: string;
  comments:
    | {
        id: number;
        content: string | null;
        author: { name: string | null };
        createdAt: string;
      }[]
    | null;
};

export default function Step1() {
  const postsQuery = useQuery({
    queryKey: ["posts"],
    queryFn: () =>
      authorizedFetch("http://localhost:5000/api/v1/Posts", {
        method: "GET",
      }).then((res) => res.json()),
  });

  return (
    <div className={styles.container}>
      <h1 className="bf-h1">Posts</h1>

      {postsQuery.isPending && <p className="bf-p">Loading...</p>}
      {postsQuery.isError && (
        <p className="bf-p">Error: {postsQuery.error.message}</p>
      )}

      {postsQuery.data?.map((post: Post) => (
        <div key={post.id} className={styles.post}>
          <h2 className="bf-h2">{post.title}</h2>
          <p className="bf-p">{post.content}</p>
          <p className={`bf-p ${styles.postMeta}`}>
            By {post.author.name} - {post.createdAt}
          </p>

          {post.comments && post.comments.length > 0 && (
            <div className={styles.comments}>
              <p className={`bf-p ${styles.commentsHeading}`}>
                Comments ({post.comments.length})
              </p>
              {post.comments.map((comment) => (
                <div key={comment.id} className={styles.comment}>
                  <p className={`bf-p ${styles.commentContent}`}>
                    {comment.content}
                  </p>
                  <p className={`bf-p ${styles.commentMeta}`}>
                    {comment.author.name} - {comment.createdAt}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
