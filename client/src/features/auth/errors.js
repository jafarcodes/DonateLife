export const fieldErrors = (err) => {
  const d = err.response?.data?.details;
  return d ? Object.fromEntries(d.map((x) => [x.field.replace(/^donor\./, ''), x.message])) : {};
};
