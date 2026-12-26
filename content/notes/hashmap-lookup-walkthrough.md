---
title: HashMap lookup, step by step
sheet: java
tags: [collections, interview]
updatedAt: 2026-12-26
---

A starter note that shows the format. Edit it, or delete it and create your own with `npm run new:note`.

## The path of one get

1. Call `hashCode()` on the key.
2. Mix the high bits into the low bits: `h ^ (h >>> 16)`.
3. Pick the bucket: `(capacity - 1) & hash`.
4. Compare keys in that bucket with `equals`.

## Why capacity is a power of two

`(capacity - 1) & hash` then gives the same result as a remainder, without a division.

```java
int hash = "java".hashCode();
int spread = hash ^ (hash >>> 16);
int bucket = (16 - 1) & spread;
```

## Say this in an interview

> Average O(1), worst case O(log n) since Java 8, because a crowded bucket turns into a tree.
