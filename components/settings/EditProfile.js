"use client";
import React from "react";
import { useState } from "react";
import { XMarkIcon, HomeIcon } from "@heroicons/react/24/outline";

const EditProfile = () => {
  return (
    <div className="flex items-center justify-center h-screen w-screen bg-bg/50">
      <div className="relative flex flex-col rounded-lg items-center justify-center h-[70vh] w-[35vw] bg-surface">
        <XMarkIcon className="h-6 w-6 text-ink absolute top-4 right-4 cursor-pointer" />

        <div className="text-ink font-bold text-center mb-4">
          Profile Picture
        </div>
        <form
          onSubmit={null}
          className="flex flex-col gap-2 w-[30vw] mx-auto p-6  rounded-lg"
        >
          <h1 className="text-ink font-semibold text-base">Bio</h1>
          <input
            type="text"
            name="bio"
            placeholder=""
            onChange={null}
            className="border bg-surface text-ink text-sm hover:bg-line border-line  p-3 mb-6 rounded-lg 
             focus:outline-none focus:ring-[1px] focus:ring-silver 
             focus:border-silver transition-all duration-200  "
          />
          <h1 className="text-ink font-semibold">Gender</h1>
          <input
            type=""
            name=""
            placeholder=""
            onChange={null}
            className="border bg-surface text-ink hover:bg-line p-3 mb-6 border-line rounded-lg 
             focus:outline-none focus:ring-[1px] focus:ring-silver 
             focus:border-silver transition-all duration-200"
          />
          <button
            type="submit"
            className="rounded-lg border border-line bg-surface px-3 py-4 text-ink transition hover:border-silver"
          >
            Update Profile
          </button>
        </form>
      </div>
    </div>
  );
};

export default EditProfile;
