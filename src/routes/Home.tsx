import {
  Button,
  Grid,
  Input,
  Section,
  TextArea,
} from "@intility/bifrost-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { authorizedFetch } from "~/auth/authorizedFetch";
import styles from "./Home.module.css";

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

function NewPostInput() {
  const [titleContent, setTitleContent] = useState("");
  const [content, setContent] = useState("");

  const queryClient = useQueryClient();

  const createPostMutation = useMutation({
    mutationFn: (data: { title: string; content: string }) =>
      authorizedFetch("http://localhost:5000/api/v1/Posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then((res) => res.json()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["posts"] }),
  });

  const handleSubmit = () => {
    createPostMutation.mutate({ content: content, title: titleContent });
  };

  return (
    <>
      <Input
        label="Tittel"
        value={titleContent}
        onChange={(e) => setTitleContent(e.target.value)}
      />
      <TextArea
        label="Innhold"
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />
      <Button type="submit" onClick={handleSubmit}>
        Submit
      </Button>
    </>
  );
}

export default function Home() {
  const meQuery = useQuery({
    queryKey: ["me"],
    queryFn: () =>
      authorizedFetch("https://graph.microsoft.com/v1.0/me", {
        method: "GET",
      }).then((res) => res.json()),
  });

  const postsQuery = useQuery<Array<Post>>({
    queryKey: ["posts"],
    queryFn: () =>
      authorizedFetch("http://localhost:5000/api/v1/Posts", {
        method: "GET",
      }).then((res) => res.json()),
  });

  return (
    <Grid className={styles.home} gap={32}>
      {meQuery.isError && <p>OH NO.....</p>}
      {meQuery.isFetching && <p>Laster...</p>}
      {meQuery.data && <p>Hei, {meQuery.data?.displayName} 🎉</p>}

      <NewPostInput />
      {postsQuery.isError && <p>Error.......</p>}
      {postsQuery.isFetching && <p>Loading......</p>}

      {postsQuery.data?.map((p) => (
        <Section key={p.id}>
          <Section.Header>{p.title}</Section.Header>
          <Section.Content>{p.content}</Section.Content>
          <Section.Content
            borderTop
            style={{ borderLeft: "3px solid var(--bfc-theme)" }}
          >
            {p.comments?.map((c) => (
              <p key={c.id}>{c.content}</p>
            ))}
          </Section.Content>
        </Section>
      ))}
    </Grid>
  );
}
