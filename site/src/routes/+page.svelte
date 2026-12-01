<script lang="ts">
    import { enhance } from '$app/forms';
    import type { ActionData } from './$types';

    let { form }: { form: ActionData } = $props();

    let submitted = $state(false)
</script>

<main class="flex flex-col items-center py-10">

    <div class="border-black border-2 p-8 sm:p-14 w-full max-w-4xl mx-auto my-8 rounded-xl flex flex-col gap-10">
        {#if !submitted}
            <form method="POST" use:enhance class="space-y-6 text-lg">
                <div>
                    <label for="name" class="block mb-3 font-semibold text-xl">Name:</label>
                    <input class="border-2 rounded-full w-full px-4 py-2" type="text" id="name" name="name" maxlength="100" placeholder="don't you know ya name?" required={true} />
                </div>

                <div>
                    <label for="email" class="block mb-3 font-semibold text-xl">Email:</label>
                    <input class="border-2 rounded-full w-full px-4 py-2" type="email" id="email" name="email" maxlength="255" placeholder="jane.doe@filianislost.com" required={true} />
                </div>

                <div>
                    <label for="message" class="block mb-3 font-semibold text-xl">Message:</label>
                    <textarea class="border-2 rounded-2xl w-full px-4 py-3" id="message" name="message" maxlength="1000" rows="4" placeholder="You want to leave me a message? Well here's your chance! I'll read it btw"></textarea>
                </div>

                <div class="w-full flex justify-center">
                    <button class="bg-black text-white px-7 py-2 rounded-full hover:bg-white hover:text-black hover:border-black hover:border-2 hover:cursor-pointer" type="submit">Submit!</button>
                </div>
            </form>
            <p class="text-sm text-center">By submitting this form, you confirm that the email provided is yours.<br/>It is possible that I add more "newslesters" to this. If I ever do, you will be opt-out by default of it. The only "newslester" I will opt-in people by default if I add it is one to notify of the arrival of new "newslesters"</p>
        {:else}
            <div>
                <h2>Submitted with success!</h2>
                <p>You are going to get a confirmation email in a couple of minutes</p>
            </div>
        {/if}
    </div>

</main>
