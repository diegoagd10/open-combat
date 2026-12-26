export interface ShrinkRequest {
  image: ImageBitmap;
  options: ImageBitmapOptions;
  reply: MessagePort;
}

self.onmessage = async ({ data }: MessageEvent<ShrinkRequest>) => {
  const { image, options, reply } = data;
  try {
    const small = await createImageBitmap(image, options);
    image.close();
    reply.postMessage(small, [small]);
  } catch (error) {
    reply.postMessage(String(error));
  }
};
