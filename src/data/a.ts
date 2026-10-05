import { Repository } from "../interfaces";

const repo: Repository = {
  roots: [
    {
      id: "fold-1",
      name: "Projects",
      description: "Top-level projects folder",
      createdAt: "2026-02-03T11:30:00Z",
      children: [
        {
          id: "fold-1-1",
          name: "Project Alpha",
          children: [],
          items: [
            {
              id: "itm-1",
              name: "Title",
              kind: "text",
              value: "Website Revamp",
              required: true,
              custom: { placeholder: "Enter project title" },
            },
            {
              id: "itm-2",
              name: "Approved",
              kind: "checkbox",
              value: false,
            },
            {
              id: "itm-3",
              name: "Budget (₹)",
              kind: "number",
              value: 250000,
              min: 0,
              custom: { currency: "INR" },
            },
            {
              id: "itm-4",
              name: "Start Date",
              kind: "date",
              value: "2026-02-10",
            },
            {
              id: "itm-5",
              name: "Category",
              kind: "select",
              options: [
                { value: "marketing", label: "Marketing" },
                { value: "engineering", label: "Engineering" },
              ],
              value: "engineering",
              required: true,
            },
          ],
        },
      ],
      items: [],
    },
  ],
};