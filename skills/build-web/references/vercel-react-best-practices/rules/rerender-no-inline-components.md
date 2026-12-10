---
title: Don't Define Components Inside Components
impact: HIGH
impactDescription: prevents remount on every render
tags: rerender, components, remount, performance
---

## Don't Define Components Inside Components

**Impact: HIGH (prevents remount on every render)**

Defining a component inside another component creates a new component type on every render. React sees a different component each time and fully remounts it, destroying all state and DOM.

A common reason developers do this is to access parent variables without passing props. Always pass props instead.

**Incorrect (remounts on every render):**

```tsx example=counterexample
function UserProfile({ user, theme }) {
  // Defined inside to access `theme` - BAD
  const Avatar = () => (
    <img
      src={user.avatarUrl}
      className={theme === 'dark' ? 'avatar-dark' : 'avatar-light'}
    />
  )

  // Defined inside to access `user` - BAD
  const Stats = () => (
    <div>
      <span>{user.followers} followers</span>
      <span>{user.posts} posts</span>
    </div>
  )

  return (
    <div>
      <Avatar />
      <Stats />
    </div>
  )
}
```

Every time `UserProfile` renders, `Avatar` and `Stats` are new component types. React unmounts the old instances and mounts new ones, losing any internal state, running effects again, and recreating DOM nodes.

**Correct (keep component types stable and pass their inputs):**

```tsx
/** Public values needed to render this profile summary. */
interface Profile {
  /** Display name used to identify the avatar. */
  name: string;
  /** Approved image URL for the profile. */
  avatarUrl: string;
  /** Current follower count. */
  followers: number;
  /** Current published post count. */
  posts: number;
}

/** Render a profile image with its identity available as alternative text. */
function Avatar({ src, name }: {
  /** Approved image URL. */
  src: string;
  /** Person represented by the image. */
  name: string;
}) {
  return <img src={src} alt={name} />;
}

/** Display the two counts used in a compact profile summary. */
function Stats({ followers, posts }: {
  /** Number of accounts following this profile. */
  followers: number;
  /** Number of posts visible to the current viewer. */
  posts: number;
}) {
  return <p>{followers} followers · {posts} posts</p>;
}

/** Compose stable child component types from the current public snapshot. */
function UserProfile({ user }: {
  /** Authorized display data; omit private account fields. */
  user: Profile;
}) {
  return (
    <div>
      <Avatar src={user.avatarUrl} name={user.name} />
      <Stats followers={user.followers} posts={user.posts} />
    </div>
  );
}
```

Unexpected remounts can reset input focus, child state, scroll position and
effects. A local render function called as a normal function is a different
case; the issue here is creating a new component type and using it as JSX.

Reference: [React preserving and resetting state](https://react.dev/learn/preserving-and-resetting-state).
