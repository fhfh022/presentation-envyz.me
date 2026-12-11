import React from "react";

function ArticleCard({ title, description, image, slug }) {
  return (
    <a
      href={slug || "#"}
      className="relative group cursor-pointer overflow-hidden duration-300 w-full max-w-sm bg-white text-gray-700 rounded-lg shadow-xs hover:shadow-lg"
    >
      <div>
        <div className="group-hover:scale-110 w-full h-52 duration-500 overflow-hidden">
          <img
            src={image}
            alt={title}
            className="w-full h-full object-cover transition-transform duration-500"
          />
        </div>
        <div className="p-4 space-y-1">
          <h3
            className="sm:text-sm line-clamp-2 lg:text-lg font-semibold text-gray-800 transition-all duration-300 
          group-hover: group-hover:-translate-y-0.5 group-hover:scale-105 " 
          >
            {title}
          </h3>
          <p
            className="text-sm text-gray-600 transition-all duration-300 
          group-hover: group-hover:-translate-y-0.5 line-clamp-2"
          >
            {description}
          </p>
        </div>
      </div>
    </a>
  );
}

export default ArticleCard;
