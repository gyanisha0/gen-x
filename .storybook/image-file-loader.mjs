export function resolveImagePlugin() {
  return {
    name: 'image-loader',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      if (source.endsWith('?ignore')) {
        const realSource = source.slice(0, -7);
        const resolved = await this.resolve(realSource, importer, {
          ...options,
          skipSelf: true
        });
        return resolved ? { ...resolved, external: true } : null;
      }
      return null;
    }
  };
}