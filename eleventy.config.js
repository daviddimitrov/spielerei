export default function (eleventyConfig) {
  // Nur index.njk wird gerendert, alles andere wird 1:1 kopiert
  eleventyConfig.addPassthroughCopy("assets");
  eleventyConfig.addPassthroughCopy("favicon.png");
  eleventyConfig.addPassthroughCopy("impressum.html");
  eleventyConfig.addPassthroughCopy("datenschutz.html");
  eleventyConfig.addPassthroughCopy("wartung_index.html");

  eleventyConfig.ignores.add("README.md");
  eleventyConfig.ignores.add("node_modules/**");

  return {
    templateFormats: ["njk"],
    dir: { input: ".", output: "_site" },
  };
}
